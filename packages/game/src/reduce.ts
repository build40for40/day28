import { DEFAULT_LEVEL_ID, gapsFor, levelById } from './levels'
import type { Action, GameState, Gap, Piece } from './types'
import { crossingMs, outcome } from './walk'

/**
 * The rules. A pure function: same state and action in, same state out, no I/O and no clocks
 * (actions carry their own times). The browser runs it today; a Durable Object can run the very
 * same function when the game goes properly multiplayer.
 *
 * An action that isn't allowed right now returns the state unchanged.
 */

export const MAX_PLAYERS = 4

export function newGame(levelId: string = DEFAULT_LEVEL_ID): GameState {
  return {
    levelId,
    phase: 'lobby',
    players: [],
    gaps: gapsFor(levelById(levelId)),
    gapIndex: 0,
    crossing: null,
    falls: 0,
    startedAt: null,
    finishedAt: null,
  }
}

export function currentGap(state: GameState): Gap | undefined {
  return state.gaps[state.gapIndex]
}

/** The gap is ready to cross once every piece has been judged. */
export function readyToCross(state: GameState): boolean {
  const gap = currentGap(state)
  return !!gap && gap.pieces.every((piece) => piece.status === 'built')
}

export function reduce(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'join': {
      if (state.phase !== 'lobby' || state.players.length >= MAX_PLAYERS) return state
      if (state.players.some((player) => player.id === action.player.id)) return state
      return { ...state, players: [...state.players, action.player] }
    }

    case 'rename': {
      const name = action.name.trim().slice(0, 24)
      if (!name) return state
      return {
        ...state,
        players: state.players.map((player) => (player.id === action.playerId ? { ...player, name } : player)),
      }
    }

    case 'start': {
      if (state.phase !== 'lobby' || state.players.length === 0) return state
      return { ...state, phase: 'building', startedAt: action.at }
    }

    case 'claim':
      return updatePiece(state, action.pieceId, (piece) =>
        piece.status === 'open' && isPlayer(state, action.playerId)
          ? { ...piece, status: 'claimed', claimedBy: action.playerId }
          : piece,
      )

    case 'release':
      return updatePiece(state, action.pieceId, (piece) =>
        piece.status === 'claimed' && piece.claimedBy === action.playerId
          ? { ...piece, status: 'open', claimedBy: null }
          : piece,
      )

    case 'draft':
      return updatePiece(state, action.pieceId, (piece) =>
        piece.status === 'claimed' && piece.claimedBy === action.playerId
          ? { ...piece, answer: action.answer.slice(0, 2000) }
          : piece,
      )

    case 'hint':
      return updatePiece(state, action.pieceId, (piece) =>
        piece.status === 'claimed' && piece.claimedBy === action.playerId
          ? { ...piece, hintsUsed: piece.hintsUsed + 1 }
          : piece,
      )

    case 'submit':
      return updatePiece(state, action.pieceId, (piece) =>
        piece.status === 'claimed' && piece.claimedBy === action.playerId && piece.answer.trim()
          ? { ...piece, status: 'judging' }
          : piece,
      )

    case 'judged':
      return updatePiece(state, action.pieceId, (piece) =>
        piece.status === 'judging'
          ? { ...piece, status: 'built', material: action.material, feedback: action.feedback }
          : piece,
      )

    case 'cross': {
      if (state.phase !== 'building' || !readyToCross(state)) return state
      const gap = currentGap(state)!
      return {
        ...state,
        phase: 'crossing',
        crossing: { gapIndex: state.gapIndex, startedAt: action.at, ...outcome(gap) },
      }
    }

    case 'crossed': {
      const { crossing } = state
      if (state.phase !== 'crossing' || !crossing) return state
      const gap = state.gaps[crossing.gapIndex]!
      if (action.at < crossing.startedAt + crossingMs(gap.pieces.length, crossing.fallsAt)) return state

      if (!crossing.holds) {
        // The toddler fell. Every weak piece goes back to its builder to try again.
        const gaps = state.gaps.map((candidate, index) =>
          index === crossing.gapIndex ? { ...candidate, pieces: candidate.pieces.map(reopenIfWeak) } : candidate,
        )
        return { ...state, phase: 'building', crossing: null, gaps, falls: state.falls + 1 }
      }

      const next = crossing.gapIndex + 1
      if (next >= state.gaps.length) {
        return { ...state, phase: 'won', crossing: null, finishedAt: action.at }
      }
      return { ...state, phase: 'building', crossing: null, gapIndex: next }
    }

    case 'reset': {
      return { ...newGame(state.levelId), players: state.players }
    }
  }
}

function isPlayer(state: GameState, playerId: string) {
  return state.players.some((player) => player.id === playerId)
}

/** Only pieces in the current gap can change, and only while the team is building. */
function updatePiece(state: GameState, pieceId: string, change: (piece: Piece) => Piece): GameState {
  if (state.phase !== 'building') return state
  const gap = currentGap(state)
  if (!gap || !gap.pieces.some((piece) => piece.id === pieceId)) return state

  let changed = false
  const pieces = gap.pieces.map((piece) => {
    if (piece.id !== pieceId) return piece
    const next = change(piece)
    changed = next !== piece
    return next
  })
  if (!changed) return state

  const gaps = state.gaps.map((candidate, index) => (index === state.gapIndex ? { ...candidate, pieces } : candidate))
  return { ...state, gaps }
}

function reopenIfWeak(piece: Piece): Piece {
  if (piece.material !== 'straw') return piece
  return { ...piece, status: 'claimed', material: null }
}
