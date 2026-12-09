/** The rules of the game as pure functions, shared by the room Worker, the fake API and the tests. */

import { BABIES, HINT_COSTS, MATERIALS, PLANK_LIMIT, PLANKS, ROLES, WIN_AT } from './content'
import type { Material, Role } from './content'

export type Phase = 'lobby' | 'mission' | 'practice' | 'watch' | 'solo' | 'collab' | 'judging' | 'result' | 'crossing' | 'card'

export interface Player {
  id: string
  name: string
  roles: Role[]
}

export interface Tick {
  pass: boolean
  reason: string
}

export interface Verdict {
  specific: Tick
  grounded: Tick
  checkable: Tick
  /** Who judged it: Claude, or the rule book when Claude isn't available. */
  by: 'ai' | 'rules'
}

export interface PlankState {
  pieces: Partial<Record<Role, string>>
  final: string
  hints: number
  verdict: Verdict | null
}

export interface Game {
  code: string
  phase: Phase
  /** Index into PLANKS. */
  plank: number
  phaseStartedAt: number
  /** When the timer runs out, or null for phases that wait for the host. */
  phaseEndsAt: number | null
  players: Player[]
  planks: PlankState[]
}

export const MAX_PLAYERS = 4

/** Seconds on the clock for each timed phase. The mission and the practice round wait for the host. */
export const PHASE_SECONDS: Partial<Record<Phase, number>> = {
  watch: 45,
  solo: 120,
  collab: 180,
}

/** If the judge hasn't answered after this long, the rule book steps in. */
export const JUDGE_TIMEOUT_MS = 45_000

export function createGame(code: string, now: number): Game {
  return {
    code,
    phase: 'lobby',
    plank: 0,
    phaseStartedAt: now,
    phaseEndsAt: null,
    players: [],
    planks: PLANKS.map(() => ({ pieces: {}, final: '', hints: 0, verdict: null })),
  }
}

export class RuleError extends Error {}

function enter(game: Game, phase: Phase, now: number) {
  game.phase = phase
  game.phaseStartedAt = now
  const seconds = PHASE_SECONDS[phase]
  game.phaseEndsAt = seconds ? now + seconds * 1000 : null
}

export function join(game: Game, id: string, name: string) {
  const known = game.players.find((player) => player.id === id)
  const clean = name.trim().slice(0, 20)
  if (known) {
    if (clean) known.name = clean
    return
  }
  if (game.phase !== 'lobby') throw new RuleError('This game has already started.')
  if (game.players.length >= MAX_PLAYERS) throw new RuleError('This game already has four players.')
  if (!clean) throw new RuleError('Add a name so your team knows who you are.')
  game.players.push({ id, name: clean, roles: [] })
}

/** Deals the four sets of secret clues round the table, so two players get two each and one player gets the lot. */
export function start(game: Game, now: number) {
  if (game.phase !== 'lobby') throw new RuleError('This game has already started.')
  if (game.players.length === 0) throw new RuleError('Nobody has joined yet.')
  for (const player of game.players) player.roles = []
  ROLES.forEach((role, index) => game.players[index % game.players.length]!.roles.push(role))
  enter(game, 'mission', now)
}

export function current(game: Game): PlankState {
  return game.planks[game.plank]!
}

/** The pen goes round the table, one player per plank. */
export function penHolder(game: Game): Player | undefined {
  return game.players[game.plank % game.players.length]
}

/** What the pen holder starts the collab with: every finished sentence under its label, in order. */
export function draftFromPieces(game: Game): string {
  const { tasks } = PLANKS[game.plank]!
  return ROLES.filter((role) => current(game).pieces[role]?.trim())
    .map((role) => `${tasks[role].label.toUpperCase()}: ${current(game).pieces[role]!.trim()}`)
    .join('\n')
}

/**
 * Moves the game on one step. Returns true when the game has just entered judging,
 * so the caller knows to go and get a verdict.
 */
export function next(game: Game, now: number): boolean {
  switch (game.phase) {
    case 'mission':
      enter(game, 'practice', now)
      return false
    case 'practice':
      enter(game, 'watch', now)
      return false
    case 'watch':
      enter(game, 'solo', now)
      return false
    case 'solo':
      current(game).final = draftFromPieces(game)
      enter(game, 'collab', now)
      return false
    case 'collab':
      current(game).final = current(game).final.trim().slice(0, PLANK_LIMIT)
      enter(game, 'judging', now)
      return true
    case 'result':
      if (game.plank < PLANKS.length - 1) {
        game.plank += 1
        enter(game, 'watch', now)
      } else {
        enter(game, 'crossing', now)
      }
      return false
    case 'crossing':
      enter(game, 'card', now)
      return false
    default:
      return false
  }
}

/** Runs the clock. Returns true when the timer has just pushed the game into judging. */
export function tick(game: Game, now: number): boolean {
  let judging = false
  while (game.phaseEndsAt !== null && now >= game.phaseEndsAt) {
    if (next(game, game.phaseEndsAt)) judging = true
  }
  return judging
}

export function setPiece(game: Game, playerId: string, role: Role, text: string) {
  if (game.phase !== 'solo') throw new RuleError('The solo round is over.')
  const player = game.players.find((candidate) => candidate.id === playerId)
  if (!player?.roles.includes(role)) throw new RuleError("That isn't your piece to write.")
  current(game).pieces[role] = text.slice(0, PLANK_LIMIT)
}

export function setFinal(game: Game, playerId: string, text: string) {
  if (game.phase !== 'collab') throw new RuleError('The collab round is over.')
  if (penHolder(game)?.id !== playerId) throw new RuleError("Somebody else holds the pen for this plank.")
  current(game).final = text.slice(0, PLANK_LIMIT * 3)
}

export function takeHint(game: Game): string {
  if (game.phase !== 'solo' && game.phase !== 'collab') throw new RuleError('Hints are for while you are building.')
  const state = current(game)
  if (state.hints >= HINT_COSTS.length) throw new RuleError('That was the last hint for this plank.')
  state.hints += 1
  return PLANKS[game.plank]!.hints[state.hints - 1]!
}

export function applyVerdict(game: Game, verdict: Verdict, now: number) {
  if (game.phase !== 'judging') return
  current(game).verdict = verdict
  enter(game, 'result', now)
}

export function ticks(verdict: Verdict): number {
  return [verdict.specific, verdict.grounded, verdict.checkable].filter((tick) => tick.pass).length
}

/** 3 ticks is metal, 2 wood, 1 straw, 0 a hole. Taking the third hint caps the plank at wood. */
export function grade(state: PlankState): number {
  if (!state.verdict || !state.final.trim()) return 0
  const earned = ticks(state.verdict)
  return state.hints >= HINT_COSTS.length ? Math.min(earned, 2) : earned
}

export function material(state: PlankState): Material {
  return MATERIALS[grade(state)]!
}

export function hintCost(game: Game): number {
  return game.planks.reduce(
    (total, state) => total + HINT_COSTS.slice(0, state.hints).reduce((sum, cost) => sum + cost, 0),
    0,
  )
}

export interface Crossing {
  /** The grade of the weakest plank, which is all that matters. */
  weakest: number
  weakestPlank: number
  /** One entry per baby, in queue order. */
  across: boolean[]
  saved: number
  hintCost: number
  score: number
  won: boolean
}

export function crossing(game: Game): Crossing {
  const grades = game.planks.map(grade)
  const weakest = Math.min(...grades)
  const across = BABIES.map((baby) => baby.weight <= weakest)
  const saved = across.filter(Boolean).length
  const cost = hintCost(game)
  return {
    weakest,
    weakestPlank: grades.indexOf(weakest),
    across,
    saved,
    hintCost: cost,
    score: saved * 10 - cost,
    won: saved >= WIN_AT,
  }
}
