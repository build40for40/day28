/** One room's API as a pure function, so the Durable Object and the fake dev server behave the same. */

import { ROLES } from './content'
import type { Role } from './content'
import {
  JUDGE_TIMEOUT_MS,
  RuleError,
  applyVerdict,
  createGame,
  join,
  next,
  setFinal,
  setPiece,
  start,
  takeHint,
  tick,
} from './engine'
import type { Game } from './engine'
import { rulesJudge } from './rules-judge'

export interface Room {
  game: Game
  /** Only the main screen knows this, so only it can start, skip and sell hints. */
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
  /** True when the game has just entered judging and somebody should go and get a verdict. */
  judge: boolean
}

type Body = Record<string, unknown>

const text = (value: unknown) => (typeof value === 'string' ? value : '')

/**
 * `action` is the last part of the path: "" to read, or create, join, host, piece or final.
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
  const fail = (status: number, message: string): Reply => ({
    status,
    body: { error: message },
    room,
    save: false,
    judge: false,
  })

  if (action === 'create') {
    if (method !== 'POST') return fail(405, 'Use POST.')
    if (room) return fail(409, 'That room code is taken.')
    const created: Room = { game: createGame(fresh.code, now), hostKey: fresh.hostKey }
    return { status: 201, body: { code: fresh.code, hostKey: fresh.hostKey }, room: created, save: true, judge: false }
  }

  if (!room) return fail(404, "There's no game with that code. Check the main screen.")
  const game = room.game
  const before = JSON.stringify(game)

  let judge = tick(game, now)
  // The judge should have answered by now, so the rule book steps in.
  if (game.phase === 'judging' && now - game.phaseStartedAt > JUDGE_TIMEOUT_MS) {
    applyVerdict(game, rulesJudge(game.plank, game.planks[game.plank]!.final), now)
  }

  try {
    if (action === '' && method === 'GET') {
      // Reading is all this one does.
    } else if (method !== 'POST') {
      return fail(405, 'Use POST.')
    } else if (action === 'join') {
      join(game, text(body.playerId), text(body.name))
    } else if (action === 'host') {
      if (body.hostKey !== room.hostKey) return fail(403, 'Only the main screen can do that.')
      if (body.do === 'start') start(game, now)
      else if (body.do === 'next') judge = next(game, now) || judge
      else if (body.do === 'hint') takeHint(game)
      else return fail(400, "The main screen asked for something this game doesn't do.")
    } else if (action === 'piece') {
      const role = ROLES.find((candidate) => candidate === body.role) as Role | undefined
      if (!role) return fail(400, "That isn't one of the four roles.")
      setPiece(game, text(body.playerId), role, text(body.text))
    } else if (action === 'final') {
      setFinal(game, text(body.playerId), text(body.text))
      if (body.lock === true) judge = next(game, now) || judge
    } else {
      return fail(404, 'Not found.')
    }
  } catch (error) {
    if (error instanceof RuleError) return fail(409, error.message)
    throw error
  }

  const view: RoomView = { game, now }
  return { status: 200, body: view, room, save: JSON.stringify(game) !== before, judge }
}

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'

/** Four letters, without the ones that get misread across a room. */
export function roomCode(random: () => number = Math.random): string {
  return Array.from({ length: 4 }, () => CODE_LETTERS[Math.floor(random() * CODE_LETTERS.length)]).join('')
}

export function isRoomCode(value: string): boolean {
  return /^[A-Z]{4}$/.test(value)
}
