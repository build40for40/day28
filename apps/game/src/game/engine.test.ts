import { describe, expect, it } from 'vitest'

import { BUILDS, CROSSERS, HINT_COST, INGREDIENTS } from './content'
import type { Ingredient } from './content'
import {
  PHASE_SECONDS,
  RuleError,
  applyRun,
  bridge,
  choose,
  createGame,
  crossing,
  join,
  maker,
  material,
  mine,
  next,
  outcome,
  planks,
  recipePlanks,
  setPiece,
  start,
  takeHint,
  tick, submit } from './engine'
import type { Game, Piece } from './engine'

const PROMPT = BUILDS.findIndex((build) => build.name === 'Prompt')
const AGENT = BUILDS.findIndex((build) => build.name === 'Agent')

function gameWith(players: number, pick = PROMPT): Game {
  const game = createGame('ABCD', 0)
  for (let n = 0; n < players; n++) join(game, `p${n}`, `Player ${n}`)
  choose(game, pick)
  start(game, 0)
  return game
}

/** A game that has heard the mission and is looking at what it builds. */
function ready(players: number, pick = PROMPT): Game {
  const game = gameWith(players, pick)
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

describe('picking what to build', () => {
  it('picks one of the six, or draws a different one from what is showing', () => {
    const game = createGame('ABCD', 0)
    choose(game, AGENT)
    expect([game.build, game.picked, game.drawn]).toEqual([AGENT, true, false])
    choose(game, 0)
    choose(game, 'draw', () => 0)
    expect([game.build, game.drawn]).toEqual([1, true])
    expect(() => choose(game, 99)).toThrow(RuleError)
  })

  it("won't start without a pick, and won't change it once started", () => {
    const game = createGame('ABCD', 0)
    join(game, 'p0', 'Sam')
    expect(() => start(game, 0)).toThrow(RuleError)
    choose(game, PROMPT)
    start(game, 0)
    expect(() => choose(game, AGENT)).toThrow(RuleError)
  })

  it('plays one round, then the crossing, then back to the lobby with the same team', () => {
    const game = ready(2)
    playRound(game, best(PROMPT))
    next(game, 0)
    expect(game.phase).toBe('crossing')
    next(game, 0)
    expect(game.phase).toBe('card')
    next(game, 0)
    expect(game.phase).toBe('lobby')
    expect(game.players).toHaveLength(2)
    expect(game.picked).toBe(false)
    expect(game.builds[PROMPT]!.done).toBe(false)
  })
})

describe('joining and starting', () => {
  it('takes up to four players and no more', () => {
    const game = createGame('ABCD', 0)
    for (let n = 0; n < 4; n++) join(game, `p${n}`, `Player ${n}`)
    expect(() => join(game, 'p4', 'Late')).toThrow(RuleError)
  })

  it('opens with the mission, then what it builds', () => {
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

describe('finishing the solo early', () => {
  it('moves on as soon as every player says they are done, and not before', () => {
    const game = ready(2)
    next(game, 0)
    expect(game.phase).toBe('solo')
    submit(game, 'p0', 5)
    expect(game.phase).toBe('solo')
    expect(() => submit(game, 'stranger', 5)).toThrow(RuleError)
    submit(game, 'p1', 9)
    expect(game.phase).toBe('collab')
    expect(game.phaseStartedAt).toBe(9)
    expect(() => submit(game, 'p0', 10)).toThrow(RuleError)
  })

  it('takes back your done when you change a piece', () => {
    const game = ready(2)
    next(game, 0)
    const holder = maker(game, game.build, 'model')!.id
    submit(game, holder, 1)
    setPiece(game, holder, 'model', null)
    submit(game, holder === 'p0' ? 'p1' : 'p0', 2)
    expect(game.phase).toBe('solo')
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

describe('the bridge', () => {
  it('has one plank per ingredient the thing needs or is helped by', () => {
    expect(recipePlanks(PROMPT)).toEqual(['model', 'instructions', 'knowledge', 'evals'])
    expect(recipePlanks(AGENT)).toEqual([...INGREDIENTS])
  })

  it('is metal for good pieces, wood for a trap, a hole for a missing piece and metal where a helper is left out', () => {
    const grades = (pieces: Partial<Record<Ingredient, Piece>>) => planks(PROMPT, pieces).map((plank) => plank.material)
    expect(grades(best(PROMPT))).toEqual(['metal', 'metal', 'metal', 'metal'])
    expect(grades({ model: { card: 'p-model-trap' }, instructions: { card: 'p-inst' } })).toEqual(['wood', 'metal', 'metal', 'metal'])
    expect(grades({ model: { card: 'p-model' } })).toEqual(['metal', 'hole', 'metal', 'metal'])
  })

  it('drops every plank one material for each piece this thing cannot use', () => {
    const pieces = { ...best(PROMPT), loop: { card: 'p-loop' } }
    expect(planks(PROMPT, pieces).map((plank) => plank.material)).toEqual(['wood', 'wood', 'wood', 'wood'])
    expect(planks(PROMPT, { ...pieces, tools: { card: 'p-tools' } })[0]!.material).toBe('straw')
  })

  it('makes nothing from nothing', () => {
    expect(planks(AGENT, {}).every((plank) => plank.material === 'hole')).toBe(true)
  })

  it('stays a gap until Tinsel has run the build', () => {
    const game = ready(1)
    expect(bridge(game)).toEqual([])
    playRound(game, best(PROMPT))
    expect(bridge(game)).toHaveLength(4)
    expect(material(game)).toBe('metal')
  })
})

describe('the crossing', () => {
  it('gets all five across a bridge of metal planks', () => {
    const game = ready(3, AGENT)
    playRound(game, best(AGENT))
    next(game, 0)
    expect(game.phase).toBe('crossing')
    const result = crossing(game)
    expect(result.saved).toBe(CROSSERS)
    expect(result.across).toEqual([true, true, true, true, true])
    expect(result.won).toBe(true)
  })

  it('is only as strong as the weakest plank, and charges for hints', () => {
    const game = ready(2, AGENT)
    next(game, 0)
    takeHint(game)
    const pieces = best(AGENT)
    delete pieces.tools
    for (const key of INGREDIENTS) {
      if (pieces[key]) setPiece(game, maker(game, game.build, key)!.id, key, pieces[key]!)
    }
    next(game, 0)
    next(game, 0)
    applyRun(game, null, 0)
    const result = crossing(game)
    expect(result.weakestPlank).toBe('tools')
    expect(result.saved).toBe(0)
    expect(result.hintCost).toBe(HINT_COST)
    expect(result.score).toBe(-HINT_COST)
  })

  it('gets everyone across without the ingredients that only help, and counts the bonus for the ones that are there', () => {
    const game = ready(2)
    playRound(game, { model: { card: 'p-model' }, instructions: { card: 'p-inst' }, knowledge: { card: 'p-know' } })
    const result = crossing(game)
    expect(result.saved).toBe(CROSSERS)
    expect(result.won).toBe(true)
    expect(result.score).toBe(50 + result.bonus)
    expect(result.bonus).toBeGreaterThan(0)
  })

  it('lets three across a wood plank, then it snaps and the rest fall in', () => {
    const game = ready(2)
    playRound(game, { model: { card: 'p-model' }, instructions: { card: 'p-inst-trap' }, knowledge: { card: 'p-know' } })
    const result = crossing(game)
    expect(result.weakestPlank).toBe('instructions')
    expect(result.across).toEqual([true, true, true, false, false])
    expect(result.won).toBe(true)
  })

  it('lets one across straw, and that is not a win', () => {
    const game = ready(2)
    playRound(game, {
      model: { card: 'p-model' },
      instructions: { card: 'p-inst-trap' },
      knowledge: { card: 'p-know' },
      tools: { card: 'p-tools' },
    })
    const result = crossing(game)
    expect(result.across).toEqual([true, false, false, false, false])
    expect(result.won).toBe(false)
  })
})
