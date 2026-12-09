/** The rules of the game as pure functions, shared by the room Worker, the fake API and the tests. */

import { BABIES, BONUS_POINTS, BUILDS, HINT_COST, INGREDIENTS, INGREDIENT_INFO, MATERIALS, WIN_AT } from './content'
import type { Card, Ingredient, Material } from './content'

export type Phase = 'lobby' | 'mission' | 'learn' | 'build' | 'result' | 'crossing' | 'card'

export interface Player {
  id: string
  name: string
}

export interface BuildState {
  /** Ids of the cards on the plank, in the order they were played. */
  played: string[]
  /** True when the team paid to see the recipe. */
  hint: boolean
  /** True once Tinsel has run the job. */
  done: boolean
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
  build: 100,
}

export function createGame(code: string, now: number): Game {
  return {
    code,
    phase: 'lobby',
    build: 0,
    phaseStartedAt: now,
    phaseEndsAt: null,
    players: [],
    builds: BUILDS.map(() => ({ played: [], hint: false, done: false })),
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

/** Who holds a card: the cards go round the table, starting one seat further on each round. */
export function owner(game: Game, build: number, cardId: string): Player | undefined {
  const index = BUILDS[build]!.cards.findIndex((card) => card.id === cardId)
  if (index < 0 || !game.players.length) return undefined
  return game.players[(index + build) % game.players.length]
}

/** The secret cards one player holds this round. */
export function hand(game: Game, playerId: string, build = game.build): Card[] {
  return BUILDS[build]!.cards.filter((card) => owner(game, build, card.id)?.id === playerId)
}

/** How many cards fit on the plank: one for every ingredient this thing needs or is helped by. */
export function slots(build: number): number {
  return Object.values(BUILDS[build]!.recipe).filter((need) => need !== 'no').length
}

/** Moves the game on one step. */
export function next(game: Game, now: number) {
  switch (game.phase) {
    case 'mission':
      enter(game, 'learn', now)
      break
    case 'learn':
      enter(game, 'build', now)
      break
    case 'build':
      current(game).done = true
      enter(game, 'result', now)
      break
    case 'result':
      if (game.build < BUILDS.length - 1) {
        game.build += 1
        enter(game, 'learn', now)
      } else {
        enter(game, 'crossing', now)
      }
      break
    case 'crossing':
      enter(game, 'card', now)
      break
  }
}

/** Runs the clock. */
export function tick(game: Game, now: number) {
  while (game.phaseEndsAt !== null && now >= game.phaseEndsAt) next(game, game.phaseEndsAt)
}

/** Puts one of your cards on the plank, or takes it back off. */
export function play(game: Game, playerId: string, cardId: string) {
  if (game.phase !== 'build') throw new RuleError('The cards are down. Look up.')
  if (owner(game, game.build, cardId)?.id !== playerId) throw new RuleError("That isn't your card.")
  const state = current(game)
  if (state.played.includes(cardId)) {
    state.played = state.played.filter((id) => id !== cardId)
    return
  }
  if (state.played.length >= slots(game.build)) throw new RuleError('The plank is full. Somebody take a card off first.')
  state.played.push(cardId)
}

export function takeHint(game: Game) {
  if (game.phase !== 'build') throw new RuleError('Hints are for while you are building.')
  current(game).hint = true
}

export interface Line {
  ingredient: Ingredient
  /** good: a needed ingredient, done well. bonus: a helpful extra. missing, trap and wrong each cost a tick. */
  kind: 'good' | 'bonus' | 'missing' | 'trap' | 'wrong'
  /** The card that was played, or empty when the ingredient is missing. */
  card: string
  text: string
}

export interface Outcome {
  lines: Line[]
  problems: number
  bonus: number
  /** 3 is metal, 2 wood, 1 straw, 0 a hole. */
  grade: number
}

/** What happens when Tinsel runs the job with exactly these cards. */
export function outcome(build: number, played: string[]): Outcome {
  const { recipe, cards } = BUILDS[build]!
  const on = cards.filter((card) => played.includes(card.id))
  const lines: Line[] = []
  for (const ingredient of INGREDIENTS) {
    const mine = on.filter((card) => card.ingredient === ingredient)
    const need = recipe[ingredient]
    for (const card of mine) {
      if (need === 'no') lines.push({ ingredient, kind: 'wrong', card: card.text, text: card.why ?? 'This thing has no use for that.' })
      else if (card.trap) lines.push({ ingredient, kind: 'trap', card: card.text, text: card.why ?? 'That went badly.' })
      else if (need === 'need') lines.push({ ingredient, kind: 'good', card: card.text, text: 'Needed, and done well.' })
      else lines.push({ ingredient, kind: 'bonus', card: card.text, text: 'Not essential here, but a nice touch.' })
    }
    // A trap already cost its tick, so only an ingredient nobody played at all counts as missing.
    if (need === 'need' && mine.length === 0) {
      lines.push({ ingredient, kind: 'missing', card: '', text: INGREDIENT_INFO[ingredient].missing })
    }
  }
  const problems = lines.filter((line) => ['missing', 'trap', 'wrong'].includes(line.kind)).length
  const bonus = lines.filter((line) => line.kind === 'bonus').length * BONUS_POINTS
  return { lines, problems, bonus, grade: on.length === 0 ? 0 : Math.max(0, 3 - problems) }
}

export function grade(game: Game, build: number): number {
  const state = game.builds[build]!
  return state.done ? outcome(build, state.played).grade : 0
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
  const bonus = game.builds.reduce((total, state, index) => total + (state.done ? outcome(index, state.played).bonus : 0), 0)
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
