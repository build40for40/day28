import { describe, expect, it } from 'vitest'

import { fakeJudge } from './judge'
import { currentGap, newGame, readyToCross, reduce } from './reduce'
import { score } from './scoring'
import type { Action, GameState, Material } from './types'
import { crossingMs, toddlerAt } from './walk'

const elf = { id: 'p1', name: 'Elf one', colour: '#c0392b' }
const other = { id: 'p2', name: 'Elf two', colour: '#27ae60' }

function play(state: GameState, ...actions: Action[]) {
  return actions.reduce(reduce, state)
}

function started() {
  return play(newGame('first-steps'), { type: 'join', player: elf }, { type: 'join', player: other }, { type: 'start', at: 0 })
}

/** Builds every piece of the current gap with the materials given, in order. */
function buildGap(state: GameState, materials: Material[]) {
  const gap = currentGap(state)!
  return gap.pieces.reduce((next, piece, index) => {
    if (piece.status === 'built') return next
    const claimed = piece.status === 'open' ? reduce(next, { type: 'claim', playerId: elf.id, pieceId: piece.id }) : next
    const by = currentGap(claimed)!.pieces[index]!.claimedBy!
    return play(
      claimed,
      { type: 'draft', playerId: by, pieceId: piece.id, answer: 'an answer' },
      { type: 'submit', playerId: by, pieceId: piece.id },
      { type: 'judged', pieceId: piece.id, material: materials[index] ?? 'wood', feedback: 'ok' },
    )
  }, state)
}

describe('the lobby', () => {
  it('seats up to four players and starts the game', () => {
    let state = newGame()
    for (let index = 0; index < 5; index++) {
      state = reduce(state, { type: 'join', player: { id: `p${index}`, name: `P${index}`, colour: '#000' } })
    }
    expect(state.players).toHaveLength(4)
    expect(reduce(state, { type: 'start', at: 10 }).phase).toBe('building')
  })
})

describe('claiming pieces', () => {
  it('lets one player hold a piece at a time', () => {
    const pieceId = currentGap(started())!.pieces[0]!.id
    const state = play(started(), { type: 'claim', playerId: elf.id, pieceId }, { type: 'claim', playerId: other.id, pieceId })
    expect(currentGap(state)!.pieces[0]!.claimedBy).toBe(elf.id)
  })

  it('lets one player hold several pieces', () => {
    const [first, second] = currentGap(started())!.pieces
    const state = play(
      started(),
      { type: 'claim', playerId: elf.id, pieceId: first!.id },
      { type: 'claim', playerId: elf.id, pieceId: second!.id },
    )
    expect(currentGap(state)!.pieces.filter((piece) => piece.claimedBy === elf.id)).toHaveLength(2)
  })

  it('ignores drafts from someone who did not claim the piece', () => {
    const pieceId = currentGap(started())!.pieces[0]!.id
    const state = play(
      started(),
      { type: 'claim', playerId: elf.id, pieceId },
      { type: 'draft', playerId: other.id, pieceId, answer: 'sneaky' },
    )
    expect(currentGap(state)!.pieces[0]!.answer).toBe('')
  })
})

describe('crossing', () => {
  it('waits until every piece is built', () => {
    expect(readyToCross(started())).toBe(false)
    expect(readyToCross(buildGap(started(), []))).toBe(true)
  })

  it('moves on to the next gap when the bridge holds', () => {
    const built = buildGap(started(), ['metal', 'wood', 'metal'])
    const crossing = reduce(built, { type: 'cross', at: 1000 })
    expect(crossing.crossing).toMatchObject({ holds: true, fallsAt: null })

    expect(reduce(crossing, { type: 'crossed', at: 1001 }).phase).toBe('crossing')
    const after = reduce(crossing, { type: 'crossed', at: 1000 + crossingMs(3, null) })
    expect(after).toMatchObject({ phase: 'building', gapIndex: 1, falls: 0 })
  })

  it('drops the toddler at the first straw piece and sends that piece back', () => {
    const built = buildGap(started(), ['metal', 'straw', 'straw'])
    const crossing = reduce(built, { type: 'cross', at: 0 })
    expect(crossing.crossing).toMatchObject({ holds: false, fallsAt: 1 })

    const after = reduce(crossing, { type: 'crossed', at: crossingMs(3, 1) })
    expect(after).toMatchObject({ phase: 'building', gapIndex: 0, falls: 1 })
    expect(currentGap(after)!.pieces.map((piece) => piece.status)).toEqual(['built', 'claimed', 'claimed'])
  })

  it('wins when the toddler crosses the last gap', () => {
    let state = started()
    while (state.phase === 'building') {
      state = reduce(buildGap(state, []), { type: 'cross', at: 0 })
      state = reduce(state, { type: 'crossed', at: 60_000 })
    }
    expect(state.phase).toBe('won')
    expect(score(state)).toBeGreaterThan(0)
  })
})

describe('the walk', () => {
  it('is the same on every screen for the same moment', () => {
    expect(toddlerAt(1500, 4, 2)).toEqual(toddlerAt(1500, 4, 2))
    expect(toddlerAt(crossingMs(4, null), 4, null)).toMatchObject({ x: 1, done: true })
    expect(toddlerAt(crossingMs(4, 2), 4, 2)).toMatchObject({ drop: 1, done: true })
  })
})

describe('the fake judge', () => {
  it('rewards effort', () => {
    expect(fakeJudge('leads').material).toBe('straw')
    expect(fakeJudge('small cafes in north London').material).toBe('wood')
    expect(fakeJudge('independent cafes in north London with two or more sites who already buy coffee wholesale').material).toBe('metal')
  })
})
