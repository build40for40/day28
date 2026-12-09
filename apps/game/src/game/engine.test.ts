import { describe, expect, it } from 'vitest'

import { BUILDS, HINT_COST, INGREDIENTS } from './content'
import type { Ingredient } from './content'
import { PHASE_SECONDS, RuleError, applyRun, createGame, crossing, join, maker, mine, next, outcome, setPiece, start, takeHint, tick } from './engine'
import type { Game, Piece } from './engine'

function gameWith(players: number): Game {
  const game = createGame('ABCD', 0)
  for (let n = 0; n < players; n++) join(game, `p${n}`, `Player ${n}`)
  start(game, 0)
  return game
}

/** A game that has heard the mission and is looking at the first concept. */
function ready(players: number): Game {
  const game = gameWith(players)
  next(game, 0)
  return game
}

/** The best card for every ingredient the recipe needs or is helped by. */
function best(build: number): Partial<Record<Ingredient, Piece>> {
  const { recipe, cards } = BUILDS[build]!
  return Object.fromEntries(
    INGREDIENTS.filter((key) => recipe[key] !== 'no').map((key) => [
      key,
      { card: cards.find((card) => card.ingredient === key && !card.trap)!.id },
    ]),
  )
}

/** Plays a round from the concept card to the result, with each maker putting in the given pieces. */
function playRound(game: Game, pieces: Partial<Record<Ingredient, Piece>>) {
  next(game, 0)
  for (const key of INGREDIENTS) {
    if (pieces[key]) setPiece(game, maker(game, game.build, key)!.id, key, pieces[key]!)
  }
  next(game, 0)
  expect(next(game, 0)).toBe(true)
  applyRun(game, null, 0)
}

describe('the content', () => {
  it('gives every build a good card for each ingredient it needs or is helped by, and a card for every ingredient', () => {
    BUILDS.forEach((build, index) => {
      expect(Object.keys(best(index)).length).toBeGreaterThan(1)
      for (const key of INGREDIENTS) expect(build.cards.some((card) => card.ingredient === key), `${build.name} ${key}`).toBe(true)
      expect(new Set(build.cards.map((card) => card.id)).size).toBe(build.cards.length)
    })
  })

  it('explains every card that can go wrong', () => {
    for (const build of BUILDS) {
      for (const card of build.cards) {
        if (card.trap || build.recipe[card.ingredient] === 'no') expect(card.why, card.id).toBeTruthy()
      }
    }
  })
})

describe('joining and starting', () => {
  it('takes up to four players and no more', () => {
    const game = createGame('ABCD', 0)
    for (let n = 0; n < 4; n++) join(game, `p${n}`, `Player ${n}`)
    expect(() => join(game, 'p4', 'Late')).toThrow(RuleError)
  })

  it('opens with the mission, then the first concept', () => {
    const game = gameWith(2)
    expect(game.phase).toBe('mission')
    next(game, 0)
    expect(game.phase).toBe('learn')
    expect(game.phaseEndsAt).toBe(PHASE_SECONDS.learn! * 1000)
  })
})

describe('making pieces', () => {
  it('gives every ingredient to exactly one player, however many are playing', () => {
    for (const players of [1, 2, 3, 4]) {
      const game = gameWith(players)
      BUILDS.forEach((_, index) => {
        expect(game.players.flatMap((player) => mine(game, player.id, index))).toHaveLength(INGREDIENTS.length)
      })
    }
  })

  it("only lets you make your own ingredients, in the solo and the collab", () => {
    const game = ready(2)
    const holder = maker(game, 0, 'model')!.id
    expect(() => setPiece(game, holder, 'model', { card: 'p-model' })).toThrow(RuleError)
    next(game, 0)
    expect(() => setPiece(game, holder === 'p0' ? 'p1' : 'p0', 'model', { card: 'p-model' })).toThrow(RuleError)
    expect(() => setPiece(game, holder, 'model', { card: 'p-inst' })).toThrow(RuleError)
    setPiece(game, holder, 'model', { card: 'p-model' })
    expect(game.builds[0]!.pieces.model).toEqual({ card: 'p-model' })
    next(game, 0)
    setPiece(game, holder, 'model', { own: '  The clever   one ' })
    expect(game.builds[0]!.pieces.model?.own).toBe(' The clever one ')
    setPiece(game, holder, 'model', null)
    expect(game.builds[0]!.pieces.model).toBeUndefined()
  })
})

describe('what a build is made of', () => {
  it('makes a metal plank from the right pieces, with a bonus for the nice touches', () => {
    const result = outcome(0, best(0))
    expect(result.grade).toBe(3)
    expect(result.problems).toBe(0)
    expect(result.bonus).toBeGreaterThan(0)
  })

  it('loses a tick for a missing ingredient, a trap, and an ingredient that thing cannot use', () => {
    expect(outcome(0, { model: { card: 'p-model' } }).lines.find((line) => line.kind === 'missing')?.ingredient).toBe('instructions')
    expect(outcome(0, { model: { card: 'p-model' }, instructions: { card: 'p-inst-trap' } }).grade).toBe(2)
    expect(outcome(0, { ...best(0), tools: { card: 'p-tools' }, loop: { card: 'p-loop' } }).grade).toBe(1)
  })

  it("counts a line in the player's own words as that ingredient", () => {
    const result = outcome(0, { model: { card: 'p-model' }, instructions: { own: 'Write a rhyme about sharks for Mia' } })
    expect(result.grade).toBe(3)
    expect(outcome(0, { ...best(0), loop: { own: 'Keep going' } }).grade).toBe(2)
  })

  it('makes nothing from nothing', () => {
    expect(outcome(3, {}).grade).toBe(0)
  })
})

describe('the clock and the run', () => {
  it('moves from the concept to the solo to the collab, then asks for a run', () => {
    const game = ready(1)
    expect(tick(game, PHASE_SECONDS.learn! * 1000)).toBe(false)
    expect(game.phase).toBe('solo')
    const end = (PHASE_SECONDS.learn! + PHASE_SECONDS.solo! + PHASE_SECONDS.collab!) * 1000
    expect(tick(game, end)).toBe(true)
    expect(game.phase).toBe('running')
    applyRun(game, { text: 'A tag.', by: 'ai' }, end)
    expect(game.phase).toBe('result')
    expect(game.builds[0]!.run?.text).toBe('A tag.')
    expect(game.builds[0]!.done).toBe(true)
  })
})

describe('the crossing', () => {
  it('gets every baby across a bridge of metal planks', () => {
    const game = ready(3)
    BUILDS.forEach((_, index) => {
      playRound(game, best(index))
      next(game, 0)
    })
    expect(game.phase).toBe('crossing')
    const result = crossing(game)
    expect(result.saved).toBe(10)
    expect(result.won).toBe(true)
  })

  it('is only as strong as the weakest plank, and charges for hints', () => {
    const game = ready(2)
    BUILDS.forEach((_, index) => {
      const pieces = best(index)
      if (index === 2) delete pieces.tools
      next(game, 0)
      if (index === 0) takeHint(game)
      for (const key of INGREDIENTS) {
        if (pieces[key]) setPiece(game, maker(game, game.build, key)!.id, key, pieces[key]!)
      }
      next(game, 0)
      next(game, 0)
      applyRun(game, null, 0)
      next(game, 0)
    })
    const result = crossing(game)
    expect(result.weakestPlank).toBe(2)
    expect(result.saved).toBe(8)
    expect(result.hintCost).toBe(HINT_COST)
    expect(result.score).toBe(80 + result.bonus - HINT_COST)
  })
})
