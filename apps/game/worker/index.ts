import { DurableObject } from 'cloudflare:workers'

import { handleRoom, isRoomCode, roomCode } from '../src/game/api'
import type { Room as RoomState } from '../src/game/api'
import { applyVerdict } from '../src/game/engine'
import { judgePlank } from './judge'

interface Env {
  ROOM: DurableObjectNamespace<Room>
  ANTHROPIC_API_KEY?: string
}

const API = '/day28/play/api'

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url)
    if (!pathname.startsWith(`${API}/rooms`)) return new Response('Not found', { status: 404 })
    const [code = '', action = ''] = pathname.slice(`${API}/rooms`.length).split('/').filter(Boolean)

    if (!code) {
      if (request.method !== 'POST') return new Response('Not found', { status: 404 })
      // Four letters collide now and then, so try a few before giving up.
      for (let attempt = 0; attempt < 5; attempt++) {
        const fresh = roomCode()
        const response = await room(env, fresh).fetch(roomRequest(fresh, 'create'))
        if (response.status !== 409) return response
      }
      return Response.json({ error: 'Every room is busy. Try again in a moment.' }, { status: 503 })
    }

    const upper = code.toUpperCase()
    if (!isRoomCode(upper) || action === 'create') {
      return Response.json({ error: 'A room code is four letters.' }, { status: 404 })
    }
    const body = request.method === 'POST' ? await request.text() : undefined
    return room(env, upper).fetch(roomRequest(upper, action, request.method, body))
  },
} satisfies ExportedHandler<Env>

function room(env: Env, code: string) {
  return env.ROOM.get(env.ROOM.idFromName(code))
}

function roomRequest(code: string, action: string, method = 'POST', body?: string) {
  const url = `https://room/?code=${code}&action=${encodeURIComponent(action)}`
  return new Request(url, { method, body, headers: { 'Content-Type': 'application/json' } })
}

/** One game. It keeps the whole room as a single JSON value and lets the shared rules change it. */
export class Room extends DurableObject<Env> {
  async fetch(request: Request) {
    const url = new URL(request.url)
    const body = request.method === 'POST' ? await request.json().catch(() => ({})) : {}
    const stored = (await this.ctx.storage.get<RoomState>('room')) ?? null
    const reply = handleRoom(
      stored,
      request.method,
      url.searchParams.get('action') ?? '',
      body && typeof body === 'object' ? (body as Record<string, unknown>) : {},
      Date.now(),
      { code: url.searchParams.get('code') ?? '', hostKey: crypto.randomUUID() },
    )
    if (reply.save && reply.room) await this.ctx.storage.put('room', reply.room)
    if (reply.judge) this.ctx.waitUntil(this.judge())
    return Response.json(reply.body, { status: reply.status })
  }

  private async judge() {
    const before = await this.ctx.storage.get<RoomState>('room')
    if (!before || before.game.phase !== 'judging') return
    const plank = before.game.plank
    const verdict = await judgePlank(this.env.ANTHROPIC_API_KEY, plank, before.game.planks[plank]!.final)

    // The rule book may have stepped in while Claude was thinking, so look again before writing.
    const after = await this.ctx.storage.get<RoomState>('room')
    if (!after || after.game.phase !== 'judging' || after.game.plank !== plank) return
    applyVerdict(after.game, verdict, Date.now())
    await this.ctx.storage.put('room', after)
  }
}
