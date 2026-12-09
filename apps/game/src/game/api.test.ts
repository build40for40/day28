import { describe, expect, it } from 'vitest'

import { handleRoom, isRoomCode, roomCode } from './api'
import type { Room, RoomView } from './api'
import { JUDGE_TIMEOUT_MS } from './engine'

const fresh = { code: 'ABCD', hostKey: 'secret' }

function newRoom(): Room {
  return handleRoom(null, 'POST', 'create', {}, 0, fresh).room!
}

describe('the room API', () => {
  it('makes a room and refuses to make it twice', () => {
    const created = handleRoom(null, 'POST', 'create', {}, 0, fresh)
    expect(created.status).toBe(201)
    expect(created.body).toEqual({ code: 'ABCD', hostKey: 'secret' })
    expect(handleRoom(created.room, 'POST', 'create', {}, 0, fresh).status).toBe(409)
  })

  it('answers 404 for a room nobody made', () => {
    expect(handleRoom(null, 'GET', '', {}, 0, fresh).status).toBe(404)
  })

  it('only lets the main screen start the game', () => {
    const room = newRoom()
    handleRoom(room, 'POST', 'join', { playerId: 'p0', name: 'Sam' }, 0, fresh)
    expect(handleRoom(room, 'POST', 'host', { hostKey: 'guess', do: 'start' }, 0, fresh).status).toBe(403)
    const reply = handleRoom(room, 'POST', 'host', { hostKey: 'secret', do: 'start' }, 0, fresh)
    expect(reply.status).toBe(200)
    expect((reply.body as RoomView).game.phase).toBe('mission')
  })

  it('explains a broken rule in plain words', () => {
    const reply = handleRoom(newRoom(), 'POST', 'join', { playerId: 'p0', name: ' ' }, 0, fresh)
    expect(reply.status).toBe(409)
    expect(reply.body).toEqual({ error: 'Add a name so your team knows who you are.' })
  })

  it('asks for a judge when the pen holder locks the plank, and falls back to the rule book if none answers', () => {
    const room = newRoom()
    handleRoom(room, 'POST', 'join', { playerId: 'p0', name: 'Sam' }, 0, fresh)
    const host = (action: string) => handleRoom(room, 'POST', 'host', { hostKey: 'secret', do: action }, 0, fresh)
    host('start')
    for (let step = 0; step < 4; step++) host('next') // practice, watch, solo, collab
    const locked = handleRoom(room, 'POST', 'final', { playerId: 'p0', text: 'Our plank.', lock: true }, 0, fresh)
    expect(locked.judge).toBe(true)
    expect(room.game.phase).toBe('judging')

    const later = handleRoom(room, 'GET', '', {}, JUDGE_TIMEOUT_MS + 1, fresh)
    expect(later.save).toBe(true)
    expect(room.game.phase).toBe('result')
    expect(room.game.planks[0]!.verdict?.by).toBe('rules')
  })
})

describe('room codes', () => {
  it('are four letters with no I or O', () => {
    const code = roomCode()
    expect(isRoomCode(code)).toBe(true)
    expect(code).not.toMatch(/[IO]/)
    expect(isRoomCode('abc1')).toBe(false)
  })
})
