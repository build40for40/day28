/** The rules of the game as pure functions, shared by the room Worker, the fake API and the tests. */

import { BONUS_POINTS, BUILDS, CROSSERS, HINT_COST, HOLDS, INGREDIENTS, INGREDIENT_INFO, MATERIALS, OWN_LIMIT, WIN_AT } from './content'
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
  /** The players who have said they are done with the solo. When everyone has, it ends early. */
  ready?: string[]
}

/**
 * One game builds one thing from the matrix: the host picks it in the lobby, or draws it.
 * Its recipe sets the bridge, one plank per ingredient it needs or is helped by, and the planks
 * appear when Tinsel has run the build.
 */
export interface Game {
  code: string
  phase: Phase
  /** Index into BUILDS: the one thing this game builds. Only means something once `picked` is true. */
  build: number
  /** True once the host has picked or drawn what to build. */
  picked: boolean
  /** True when the pick came out of the draw. */
  drawn: boolean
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
    picked: false,
    drawn: false,
    phaseStartedAt: now,
    phaseEndsAt: null,
    players: [],
    builds: freshBuilds(),
  }
}

function freshBuilds(): BuildState[] {
  return BUILDS.map(() => ({ pieces: {}, hint: false, done: false, run: null }))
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

/** The host picks what this game builds, or draws it at random. Either can change until the game starts. */
export function choose(game: Game, which: number | 'draw', random: () => number = Math.random) {
  if (game.phase !== 'lobby') throw new RuleError('This game has already started.')
  if (which === 'draw') {
    // A fresh draw never lands on what's already showing, so the button always does something.
    const options = BUILDS.map((_, index) => index).filter((index) => !game.picked || index !== game.build)
    game.build = options[Math.floor(random() * options.length)]!
  } else {
    if (!Number.isInteger(which) || !BUILDS[which]) throw new RuleError("That isn't one of the six.")
    game.build = which
  }
  game.picked = true
  game.drawn = which === 'draw'
}

export function start(game: Game, now: number) {
  if (game.phase !== 'lobby') throw new RuleError('This game has already started.')
  if (game.players.length === 0) throw new RuleError('Nobody has joined yet.')
  if (!game.picked) throw new RuleError('Pick what you are building first, or draw one.')
  enter(game, 'mission', now)
}

/** Back to the lobby with the same team, to pick something else. */
function again(game: Game, now: number) {
  game.picked = false
  game.drawn = false
  game.builds = freshBuilds()
  enter(game, 'lobby', now)
}

export function current(game: Game): BuildState {
  return game.builds[game.build]!
}

/** Who makes an ingredient: the six go round the table, starting one seat further on for each thing in the matrix. */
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
      enter(game, 'crossing', now)
      return false
    case 'crossing':
      enter(game, 'card', now)
      return false
    case 'card':
      again(game, now)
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
  // Changing a piece in the solo means you are not done after all.
  if (game.phase === 'solo') state.ready = (state.ready ?? []).filter((id) => id !== playerId)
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

/** A player says they are done with the solo. When every player has, the build goes up on the big screen early. */
export function submit(game: Game, playerId: string, now: number) {
  if (game.phase !== 'solo') throw new RuleError('The solo is over. Look up.')
  if (!game.players.some((player) => player.id === playerId)) throw new RuleError("You aren't in this game.")
  const state = current(game)
  state.ready = [...new Set([...(state.ready ?? []), playerId])]
  if (game.players.every((player) => state.ready!.includes(player.id))) enter(game, 'collab', now)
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

/** The ingredients a thing needs or is helped by, in matrix order. Each one is a plank of its bridge. */
export function recipePlanks(build: number): Ingredient[] {
  return INGREDIENTS.filter((ingredient) => BUILDS[build]!.recipe[ingredient] !== 'no')
}

export interface Plank {
  ingredient: Ingredient
  /** 3 is metal, 2 wood, 1 straw, 0 a hole. */
  grade: number
  material: Material
}

/**
 * The bridge Tinsel's build makes, one plank per ingredient in the recipe. A good piece is metal, a trap wood,
 * a missing piece a hole. An ingredient that only helps is metal when left out: it earns a bonus when it is there. Each piece for an ingredient this thing can't use
 * confuses Tinsel and drops every plank one material.
 */
export function planks(build: number, pieces: Partial<Record<Ingredient, Piece>>): Plank[] {
  const { lines } = outcome(build, pieces)
  const wrong = lines.filter((line) => line.kind === 'wrong').length
  const nothing = INGREDIENTS.every((ingredient) => !pieceText(build, pieces[ingredient]))
  return recipePlanks(build).map((ingredient) => {
    const kind = lines.find((line) => line.ingredient === ingredient)?.kind
    const base = nothing ? 0 : kind === 'good' || kind === 'bonus' ? 3 : kind === 'trap' ? 2 : kind === 'missing' ? 0 : 3
    const grade = Math.max(0, base - wrong)
    return { ingredient, grade, material: MATERIALS[grade]! }
  })
}

/** The bridge so far: no planks until Tinsel has run the build. */
export function bridge(game: Game): Plank[] {
  const state = current(game)
  return game.picked && state.done ? planks(game.build, state.pieces) : []
}

/** What the weakest plank is made of, which is what the bridge is made of. A hole until it is built. */
export function material(game: Game): Material {
  const built = bridge(game)
  return MATERIALS[built.length ? Math.min(...built.map((plank) => plank.grade)) : 0]!
}

export interface Crossing {
  /** The grade of the weakest plank, which is all that matters. */
  weakest: number
  /** The ingredient of the weakest plank, or null when nothing was built. */
  weakestPlank: Ingredient | null
  /** One entry per character in the line up, in order: true across, false in the river. */
  across: boolean[]
  saved: number
  bonus: number
  hintCost: number
  score: number
  won: boolean
}

export function crossing(game: Game): Crossing {
  const built = bridge(game)
  const weakest = built.length ? Math.min(...built.map((plank) => plank.grade)) : 0
  // The weakest plank holds this many, then breaks, and a broken plank is a hole for everyone after.
  const holds = HOLDS[weakest as 0 | 1 | 2 | 3] ?? 0
  const across = Array.from({ length: CROSSERS }, (_, place) => place < holds)
  const saved = across.filter(Boolean).length
  const state = current(game)
  const bonus = state.done ? outcome(game.build, state.pieces).bonus : 0
  const hintCost = state.hint ? HINT_COST : 0
  return {
    weakest,
    weakestPlank: built.find((plank) => plank.grade === weakest)?.ingredient ?? null,
    across,
    saved,
    bonus,
    hintCost,
    score: saved * 10 + bonus - hintCost,
    won: saved >= WIN_AT,
  }
}
