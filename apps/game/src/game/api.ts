/** One room's API as a pure function, so the Durable Object and the fake dev server behave the same. */

import { INGREDIENTS } from './content'
import { RUN_TIMEOUT_MS, RuleError, applyRun, choose, createGame, join, next, setPiece, start, submit, takeHint, tick } from './engine'
import type { Game } from './engine'

export interface Room {
  game: Game
  /** Only the main screen knows this, so only it can pick, start, move on and sell hints. */
  hostKey: string
}

/** What every client polls for. */
export interface RoomView {
  game: Game
  /** The server's clock, so every screen counts down together. */
  now: number
}

export interface Reply {
  status: number
  body: unknown
  /** The room after this request, or null when there still isn't one. */
  room: Room | null
  /** True when the room changed and needs saving. */
  save: boolean
  /** True when the build has just been locked and somebody should go and ask Tinsel to run it. */
  run: boolean
}

type Body = Record<string, unknown>

const text = (value: unknown) => (typeof value === 'string' ? value : '')

/**
 * `action` is the last part of the path: "" to read, or create, join, host, piece or ready.
 * Host actions are pick (with `which`, a BUILDS index or "draw"), start, next and hint.
 * `fresh` supplies the code and host key for a room that's about to be created.
 */
export function handleRoom(
  room: Room | null,
  method: string,
  action: string,
  body: Body,
  now: number,
  fresh: { code: string; hostKey: string },
): Reply {
  const fail = (status: number, message: string): Reply => ({ status, body: { error: message }, room, save: false, run: false })

  if (action === 'create') {
    if (method !== 'POST') return fail(405, 'Use POST.')
    if (room) return fail(409, 'That room code is taken.')
    const created: Room = { game: createGame(fresh.code, now), hostKey: fresh.hostKey }
    return { status: 201, body: { code: fresh.code, hostKey: fresh.hostKey }, room: created, save: true, run: false }
  }

  if (!room) return fail(404, "There's no game with that code. Check the main screen.")
  const game = room.game
  // A room saved by an older version of the game can't be played by this one.
  if (!Array.isArray(game.builds) || game.builds.some((state) => !state.pieces) || typeof game.picked !== 'boolean') {
    return fail(410, 'That game is from an older version. Start a new one on the big screen.')
  }
  const before = JSON.stringify(game)

  let run = tick(game, now)
  // Tinsel should have answered by now, so the cards speak for themselves.
  if (game.phase === 'running' && now - game.phaseStartedAt > RUN_TIMEOUT_MS) applyRun(game, null, now)

  try {
    if (action === '' && method === 'GET') {
      // Reading is all this one does.
    } else if (method !== 'POST') {
      return fail(405, 'Use POST.')
    } else if (action === 'join') {
      join(game, text(body.playerId), text(body.name))
    } else if (action === 'host') {
      if (body.hostKey !== room.hostKey) return fail(403, 'Only the main screen can do that.')
      if (body.do === 'pick') choose(game, body.which === 'draw' ? 'draw' : Number(body.which))
      else if (body.do === 'start') start(game, now)
      else if (body.do === 'next') run = next(game, now) || run
      else if (body.do === 'hint') takeHint(game)
      else return fail(400, "The main screen asked for something this game doesn't do.")
    } else if (action === 'piece') {
      const ingredient = INGREDIENTS.find((candidate) => candidate === body.ingredient)
      if (!ingredient) return fail(400, "That isn't one of the six ingredients.")
      const piece = body.own || body.card ? { own: text(body.own), card: text(body.card) } : null
      setPiece(game, text(body.playerId), ingredient, piece)
    } else if (action === 'ready') {
      submit(game, text(body.playerId), now)
    } else {
      return fail(404, 'Not found.')
    }
  } catch (error) {
    if (error instanceof RuleError) return fail(409, error.message)
    throw error
  }

  const view: RoomView = { game, now }
  return { status: 200, body: view, room, save: JSON.stringify(game) !== before, run }
}

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'

/** Four letters, without the ones that get misread across a room. */
export function roomCode(random: () => number = Math.random): string {
  return Array.from({ length: 4 }, () => CODE_LETTERS[Math.floor(random() * CODE_LETTERS.length)]).join('')
}

export function isRoomCode(value: string): boolean {
  return /^[A-Z]{4}$/.test(value)
}
