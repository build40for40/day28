import { describe, expect, it } from 'vitest'

import { BUILDS, HINT_COST, INGREDIENTS } from './content'
import { PHASE_SECONDS, RuleError, createGame, crossing, hand, join, next, outcome, owner, play, slots, start, takeHint, tick } from './engine'
import type { Game } from './engine'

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
function best(build: number): string[] {
  const { recipe, cards } = BUILDS[build]!
  return INGREDIENTS.filter((key) => recipe[key] !== 'no').map(
    (key) => cards.find((card) => card.ingredient === key && !card.trap)!.id,
  )
}

/** Plays a round from the concept card to the result with the given cards. */
function playRound(game: Game, cards: string[]) {
  next(game, 0)
  for (const id of cards) play(game, owner(game, game.build, id)!.id, id)
  next(game, 0)
}

describe('the content', () => {
  it('gives every build a good card for each ingredient it needs or is helped by', () => {
    BUILDS.forEach((build, index) => {
      expect(best(index)).toHaveLength(slots(index))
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

describe('the cards', () => {
  it('deals every card to exactly one player, however many are playing', () => {
    for (const players of [1, 2, 3, 4]) {
      const game = gameWith(players)
      BUILDS.forEach((build, index) => {
        const dealt = game.players.flatMap((player) => hand(game, player.id, index))
        expect(dealt).toHaveLength(build.cards.length)
      })
    }
  })

  it("only lets you play your own cards, and only while you're building", () => {
    const game = gameWith(2)
    next(game, 0)
    const card = BUILDS[0]!.cards[0]!.id
    const holder = owner(game, 0, card)!.id
    expect(() => play(game, holder, card)).toThrow(RuleError)
    next(game, 0)
    expect(() => play(game, holder === 'p0' ? 'p1' : 'p0', card)).toThrow(RuleError)
    play(game, holder, card)
    expect(game.builds[0]!.played).toEqual([card])
    play(game, holder, card)
    expect(game.builds[0]!.played).toEqual([])
  })

  it('stops taking cards when the plank is full', () => {
    const game = gameWith(1)
    next(game, 0)
    next(game, 0)
    const cards = BUILDS[0]!.cards.map((card) => card.id)
    for (const id of cards.slice(0, slots(0))) play(game, 'p0', id)
    expect(() => play(game, 'p0', cards[slots(0)]!)).toThrow(RuleError)
  })
})

describe('running the job', () => {
  it('builds a metal plank from the right cards, with a bonus for the nice touches', () => {
    const result = outcome(0, best(0))
    expect(result.grade).toBe(3)
    expect(result.problems).toBe(0)
    expect(result.bonus).toBeGreaterThan(0)
  })

  it('loses a tick for a missing ingredient, a trap, and an ingredient that thing cannot use', () => {
    expect(outcome(0, ['p-model']).lines.find((line) => line.kind === 'missing')?.ingredient).toBe('instructions')
    expect(outcome(0, ['p-model', 'p-inst', 'p-inst-trap']).grade).toBe(2)
    expect(outcome(0, ['p-model', 'p-inst', 'p-tools', 'p-loop']).grade).toBe(1)
  })

  it('charges one tick for a trap, not two', () => {
    const result = outcome(0, ['p-model-trap', 'p-inst'])
    expect(result.lines.filter((line) => line.ingredient === 'model').map((line) => line.kind)).toEqual(['trap'])
    expect(result.grade).toBe(2)
  })

  it('builds nothing from an empty plank', () => {
    expect(outcome(3, []).grade).toBe(0)
  })

  it('runs the job when the clock runs out', () => {
    const game = gameWith(1)
    next(game, 0)
    tick(game, PHASE_SECONDS.learn! * 1000)
    expect(game.phase).toBe('build')
    tick(game, (PHASE_SECONDS.learn! + PHASE_SECONDS.build!) * 1000)
    expect(game.phase).toBe('result')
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
      next(game, 0)
      if (index === 0) takeHint(game)
      const cards = index === 2 ? best(index).slice(0, 1) : best(index)
      for (const id of cards) play(game, owner(game, game.build, id)!.id, id)
      next(game, 0)
      next(game, 0)
    })
    const result = crossing(game)
    expect(result.weakestPlank).toBe(2)
    expect(result.weakest).toBe(2)
    expect(result.saved).toBe(8)
    expect(result.hintCost).toBe(HINT_COST)
    expect(result.score).toBe(80 + result.bonus - HINT_COST)
  })
})
