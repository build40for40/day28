import { describe, expect, it } from 'vitest'

import { BABIES, PLANK_LIMIT, PLANKS } from './content'
import {
  RuleError,
  applyVerdict,
  createGame,
  crossing,
  current,
  grade,
  join,
  material,
  next,
  penHolder,
  setFinal,
  setPiece,
  start,
  takeHint,
  tick,
} from './engine'
import type { Game, Verdict } from './engine'

const verdict = (passes: number): Verdict => {
  const mark = (index: number) => ({ pass: index < passes, reason: 'because' })
  return { specific: mark(0), grounded: mark(1), checkable: mark(2), by: 'rules' }
}

function started(players: number): Game {
  const game = createGame('ABCD', 0)
  for (let index = 0; index < players; index++) join(game, `p${index}`, `Player ${index}`)
  start(game, 0)
  next(game, 0) // practice
  next(game, 0) // watch
  return game
}

/** Plays one plank from the watch to the result, with the given number of ticks. */
function playPlank(game: Game, passes: number) {
  next(game, 0) // solo
  setPiece(game, penHolder(game)!.id, penHolder(game)!.roles[0]!, 'Our plank.')
  next(game, 0) // collab
  expect(next(game, 0)).toBe(true) // judging
  applyVerdict(game, verdict(passes), 0)
}

describe('joining and roles', () => {
  it('gives four players one role each', () => {
    const game = started(4)
    expect(game.players.map((player) => player.roles)).toEqual([['briefer'], ['librarian'], ['coach'], ['fixer']])
  })

  it('shares the roles out when there are fewer than four', () => {
    expect(started(2).players.map((player) => player.roles)).toEqual([
      ['briefer', 'coach'],
      ['librarian', 'fixer'],
    ])
    expect(started(1).players[0]!.roles).toHaveLength(4)
  })

  it('turns away a fifth player and anyone late', () => {
    const lobby = createGame('ABCD', 0)
    for (let index = 0; index < 4; index++) join(lobby, `p${index}`, 'Sam')
    expect(() => join(lobby, 'p4', 'Late')).toThrow(RuleError)
    expect(() => join(started(1), 'new', 'Late')).toThrow(RuleError)
  })

  it('lets a player who refreshes back in', () => {
    const game = started(2)
    expect(() => join(game, 'p0', 'Player 0')).not.toThrow()
    expect(game.players).toHaveLength(2)
  })
})

describe('a plank', () => {
  it('waits for the host through the mission and the practice round', () => {
    const game = createGame('ABCD', 0)
    join(game, 'p0', 'Sam')
    start(game, 0)
    expect(game.phase).toBe('mission')
    expect(tick(game, 999_000)).toBe(false)
    expect(game.phase).toBe('mission')
    next(game, 0)
    expect(game.phase).toBe('practice')
  })

  it('runs watch, solo and collab on the clock and then waits for the judge', () => {
    const game = started(4)
    expect(game.phase).toBe('watch')
    tick(game, 45_000)
    expect(game.phase).toBe('solo')
    tick(game, 165_000)
    expect(game.phase).toBe('collab')
    expect(tick(game, 345_000)).toBe(true)
    expect(game.phase).toBe('judging')
    expect(tick(game, 999_000)).toBe(false)
    expect(game.phase).toBe('judging')
  })

  it('only lets players write from their own clues, and only the pen holder edit the plank', () => {
    const game = started(4)
    next(game, 0)
    expect(() => setPiece(game, 'p1', 'briefer', 'Not mine')).toThrow(RuleError)
    setPiece(game, 'p0', 'briefer', 'Friendly neighbour.')
    setPiece(game, 'p1', 'librarian', 'Children on the Nice List.')
    next(game, 0)
    expect(current(game).final).toBe('WHO IT IS: Friendly neighbour.\nWHO GETS A PRESENT: Children on the Nice List.')
    expect(penHolder(game)!.id).toBe('p0')
    expect(() => setFinal(game, 'p1', 'Mine now')).toThrow(RuleError)
  })

  it('cuts an overlong plank to the limit when the clock runs out', () => {
    const game = started(1)
    next(game, 0)
    next(game, 0)
    setFinal(game, 'p0', 'x'.repeat(PLANK_LIMIT + 50))
    next(game, 0)
    expect(current(game).final).toHaveLength(PLANK_LIMIT)
  })
})

describe('scoring', () => {
  it('turns ticks into materials', () => {
    const game = started(1)
    playPlank(game, 2)
    expect(material(game.planks[0]!)).toBe('wood')
  })

  it('caps a plank at wood after the third hint', () => {
    const game = started(1)
    next(game, 0)
    takeHint(game)
    takeHint(game)
    takeHint(game)
    expect(() => takeHint(game)).toThrow(RuleError)
    setPiece(game, 'p0', 'briefer', 'Our plank.')
    next(game, 0)
    next(game, 0)
    applyVerdict(game, verdict(3), 0)
    expect(grade(game.planks[0]!)).toBe(2)
  })

  it('lets the weakest plank decide the crossing', () => {
    const game = started(1)
    for (const passes of [3, 2, 3]) {
      playPlank(game, passes)
      next(game, 0)
    }
    expect(game.phase).toBe('crossing')
    const result = crossing(game)
    expect(result.weakestPlank).toBe(1)
    expect(result.saved).toBe(8)
    expect(result.won).toBe(true)
    expect(result.score).toBe(80)
  })

  it('saves everyone on an all metal bridge and only the light babies on straw', () => {
    const metal = started(1)
    const straw = started(1)
    for (let index = 0; index < PLANKS.length; index++) {
      playPlank(metal, 3)
      next(metal, 0)
      playPlank(straw, 1)
      next(straw, 0)
    }
    expect(crossing(metal).saved).toBe(BABIES.length)
    expect(crossing(straw).saved).toBe(4)
    expect(crossing(straw).won).toBe(false)
  })

  it('takes hints off the score', () => {
    const game = started(1)
    next(game, 0)
    takeHint(game)
    takeHint(game)
    expect(crossing(game).hintCost).toBe(7)
  })
})

describe('the pen', () => {
  it('goes round the table, one player per plank', () => {
    const game = started(2)
    expect(penHolder(game)!.id).toBe('p0')
    playPlank(game, 3)
    next(game, 0)
    expect(penHolder(game)!.id).toBe('p1')
  })
})
