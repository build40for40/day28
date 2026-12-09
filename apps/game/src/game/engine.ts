/** The rules of the game as pure functions, shared by the room Worker, the fake API and the tests. */

import { BABIES, BONUS_POINTS, BUILDS, HINT_COST, INGREDIENTS, INGREDIENT_INFO, MATERIALS, OWN_LIMIT, WIN_AT } from './content'
import type { Ingredient, Material } from './content'

export type Phase = 'lobby' | 'mission' | 'learn' | 'solo' | 'collab' | 'running' | 'result' | 'crossing' | 'card'

export interface Player {
  id: string
  name: string
}

/** What one player made for one ingredient: a card from their hand, or a line of their own. Nothing means they left it out. */
export interface Piece {
  card?: string
  own?: string
}

/** What Tinsel handed back when it ran the build for real. */
export interface Run {
  text: string
  /** Claude played Tinsel, or the line was busy and the cards speak for themselves. */
  by: 'ai' | 'cards'
}

export interface BuildState {
  pieces: Partial<Record<Ingredient, Piece>>
  /** True when the team paid to see the recipe. */
  hint: boolean
  /** True once Tinsel has run the job. */
  done: boolean
  run: Run | null
}

export interface Game {
  code: string
  phase: Phase
  /** Index into BUILDS. */
  build: number
  phaseStartedAt: number
  /** When the timer runs out, or null for phases that wait for the host. */
  phaseEndsAt: number | null
  players: Player[]
  builds: BuildState[]
}

export const MAX_PLAYERS = 4

/** Seconds on the clock for each timed phase. Everything else waits for the host. */
export const PHASE_SECONDS: Partial<Record<Phase, number>> = {
  learn: 30,
  solo: 75,
  collab: 90,
}

/** If Tinsel hasn't answered after this long, the cards speak for themselves. */
export const RUN_TIMEOUT_MS = 25_000

export function createGame(code: string, now: number): Game {
  return {
    code,
    phase: 'lobby',
    build: 0,
    phaseStartedAt: now,
    phaseEndsAt: null,
    players: [],
    builds: BUILDS.map(() => ({ pieces: {}, hint: false, done: false, run: null })),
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
  game.players.push({ id, name: clean })
}

export function start(game: Game, now: number) {
  if (game.phase !== 'lobby') throw new RuleError('This game has already started.')
  if (game.players.length === 0) throw new RuleError('Nobody has joined yet.')
  enter(game, 'mission', now)
}

export function current(game: Game): BuildState {
  return game.builds[game.build]!
}

/** Who makes an ingredient this round: the six go round the table, starting one seat further on each round. */
export function maker(game: Game, build: number, ingredient: Ingredient): Player | undefined {
  if (!game.players.length) return undefined
  return game.players[(INGREDIENTS.indexOf(ingredient) + build) % game.players.length]
}

/** The ingredients one player is making this round. */
export function mine(game: Game, playerId: string, build = game.build): Ingredient[] {
  return INGREDIENTS.filter((ingredient) => maker(game, build, ingredient)?.id === playerId)
}

/** The words a piece puts into the build, or an empty string when it was left out. */
export function pieceText(build: number, piece: Piece | undefined): string {
  if (!piece) return ''
  if (piece.own?.trim()) return piece.own.trim()
  return BUILDS[build]!.cards.find((card) => card.id === piece.card)?.text ?? ''
}

/**
 * Moves the game on one step. Returns true when the game has just started running the build,
 * so the caller knows to go and ask Tinsel.
 */
export function next(game: Game, now: number): boolean {
  switch (game.phase) {
    case 'mission':
      enter(game, 'learn', now)
      return false
    case 'learn':
      enter(game, 'solo', now)
      return false
    case 'solo':
      enter(game, 'collab', now)
      return false
    case 'collab':
      enter(game, 'running', now)
      return true
    case 'result':
      if (game.build < BUILDS.length - 1) {
        game.build += 1
        enter(game, 'learn', now)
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

/** Runs the clock. Returns true when the timer has just started the run. */
export function tick(game: Game, now: number): boolean {
  let running = false
  while (game.phaseEndsAt !== null && now >= game.phaseEndsAt) {
    if (next(game, game.phaseEndsAt)) running = true
  }
  return running
}

/** Sets what you made for one of your ingredients: a card, a line of your own, or nothing to leave it out. */
export function setPiece(game: Game, playerId: string, ingredient: Ingredient, piece: Piece | null) {
  if (game.phase !== 'solo' && game.phase !== 'collab') throw new RuleError('The build is locked. Look up.')
  if (maker(game, game.build, ingredient)?.id !== playerId) throw new RuleError("That ingredient isn't yours to make.")
  const state = current(game)
  const own = piece?.own?.replace(/\s+/g, ' ').slice(0, OWN_LIMIT)
  if (own?.trim()) {
    state.pieces[ingredient] = { own }
  } else if (piece?.card) {
    const card = BUILDS[game.build]!.cards.find((candidate) => candidate.id === piece.card)
    if (card?.ingredient !== ingredient) throw new RuleError("That card isn't that ingredient.")
    state.pieces[ingredient] = { card: card.id }
  } else {
    delete state.pieces[ingredient]
  }
}

export function takeHint(game: Game) {
  if (game.phase !== 'solo' && game.phase !== 'collab') throw new RuleError('Hints are for while you are building.')
  current(game).hint = true
}

/** Tinsel has run the build, or didn't answer, in which case the cards speak for themselves. */
export function applyRun(game: Game, run: Run | null, now: number) {
  if (game.phase !== 'running') return
  const state = current(game)
  state.run = run
  state.done = true
  enter(game, 'result', now)
}

export interface Line {
  ingredient: Ingredient
  /** good: a needed ingredient, done well. bonus: a helpful extra. missing, trap and wrong each cost a tick. */
  kind: 'good' | 'bonus' | 'missing' | 'trap' | 'wrong'
  /** What was put in, or empty when the ingredient is missing. */
  piece: string
  text: string
}

export interface Outcome {
  lines: Line[]
  problems: number
  bonus: number
  /** 3 is metal, 2 wood, 1 straw, 0 a hole. */
  grade: number
}

/** What the build is made of, ingredient by ingredient. */
export function outcome(build: number, pieces: Partial<Record<Ingredient, Piece>>): Outcome {
  const { recipe, cards } = BUILDS[build]!
  const lines: Line[] = []
  for (const ingredient of INGREDIENTS) {
    const need = recipe[ingredient]
    const piece = pieceText(build, pieces[ingredient])
    if (!piece) {
      if (need === 'need') lines.push({ ingredient, kind: 'missing', piece: '', text: INGREDIENT_INFO[ingredient].missing })
      continue
    }
    const card = pieces[ingredient]?.own?.trim() ? undefined : cards.find((candidate) => candidate.id === pieces[ingredient]?.card)
    if (need === 'no') {
      const why = cards.find((candidate) => candidate.ingredient === ingredient)?.why
      lines.push({ ingredient, kind: 'wrong', piece, text: why ?? 'This thing has no use for that.' })
    } else if (card?.trap) {
      lines.push({ ingredient, kind: 'trap', piece, text: card.why ?? 'That went badly.' })
    } else if (need === 'need') {
      lines.push({ ingredient, kind: 'good', piece, text: card ? 'Needed, and done well.' : 'Needed, and in your own words.' })
    } else {
      lines.push({ ingredient, kind: 'bonus', piece, text: 'Not essential here, but a nice touch.' })
    }
  }
  const problems = lines.filter((line) => ['missing', 'trap', 'wrong'].includes(line.kind)).length
  const bonus = lines.filter((line) => line.kind === 'bonus').length * BONUS_POINTS
  const nothing = INGREDIENTS.every((ingredient) => !pieceText(build, pieces[ingredient]))
  return { lines, problems, bonus, grade: nothing ? 0 : Math.max(0, 3 - problems) }
}

export function grade(game: Game, build: number): number {
  const state = game.builds[build]!
  return state.done ? outcome(build, state.pieces).grade : 0
}

export function material(game: Game, build: number): Material {
  return MATERIALS[grade(game, build)]!
}

export interface Crossing {
  /** The grade of the weakest plank, which is all that matters. */
  weakest: number
  weakestPlank: number
  /** One entry per baby, in queue order. */
  across: boolean[]
  saved: number
  bonus: number
  hintCost: number
  score: number
  won: boolean
}

export function crossing(game: Game): Crossing {
  const grades = BUILDS.map((_, index) => grade(game, index))
  const weakest = Math.min(...grades)
  const across = BABIES.map((baby) => baby.weight <= weakest)
  const saved = across.filter(Boolean).length
  const bonus = game.builds.reduce((total, state, index) => total + (state.done ? outcome(index, state.pieces).bonus : 0), 0)
  const hintCost = game.builds.filter((state) => state.hint).length * HINT_COST
  return {
    weakest,
    weakestPlank: grades.indexOf(weakest),
    across,
    saved,
    bonus,
    hintCost,
    score: saved * 10 + bonus - hintCost,
    won: saved >= WIN_AT,
  }
}
