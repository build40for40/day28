import { ref, shallowReadonly, shallowRef } from 'vue'

import { crossingMs, newGame, reduce, type Action, type GameState } from '@day28/game'

import { judge as judgeOnline, type JudgeResult } from './judge'
import type { Room } from './room'

const SAVED = 'day28-game'

/**
 * The whole game in this browser. It runs `reduce` and does the two jobs a server will do later:
 * asks the judge about each submitted piece, and ends each crossing when the walk is over.
 */
export function createLocalRoom(judge: (request: Parameters<typeof judgeOnline>[0]) => Promise<JudgeResult> = judgeOnline): Room {
  const state = shallowRef<GameState>(load() ?? newGame())
  const judgedBy = ref<'claude' | 'fake'>('claude')

  function send(action: Action) {
    const before = state.value
    const after = reduce(before, action)
    if (after === before) return
    state.value = after
    save(after)
    afterAction(action, after)
  }

  function afterAction(action: Action, after: GameState) {
    if (action.type === 'submit') {
      const piece = after.gaps.flatMap((gap) => gap.pieces).find((candidate) => candidate.id === action.pieceId)
      if (piece?.status !== 'judging') return
      void judge({ lessonId: piece.lessonId, taskId: piece.taskId, answer: piece.answer }).then((result) => {
        judgedBy.value = result.by
        send({ type: 'judged', pieceId: piece.id, material: result.material, feedback: result.feedback })
      })
    }
    if (action.type === 'cross' && after.crossing) {
      const pieces = after.gaps[after.crossing.gapIndex]!.pieces.length
      const ends = after.crossing.startedAt + crossingMs(pieces, after.crossing.fallsAt)
      setTimeout(() => send({ type: 'crossed', at: Date.now() }), Math.max(0, ends - Date.now()) + 50)
    }
  }

  // After a refresh, re-judge anything that was waiting and finish any walk that was under way.
  if (state.value.phase === 'crossing') setTimeout(() => send({ type: 'crossed', at: Date.now() }), 0)
  for (const piece of state.value.gaps.flatMap((gap) => gap.pieces)) {
    if (piece.status === 'judging') {
      void judge({ lessonId: piece.lessonId, taskId: piece.taskId, answer: piece.answer }).then((result) =>
        send({ type: 'judged', pieceId: piece.id, material: result.material, feedback: result.feedback }),
      )
    }
  }

  return { state: shallowReadonly(state), judgedBy: shallowReadonly(judgedBy), send }
}

function load(): GameState | null {
  try {
    const saved = localStorage.getItem(SAVED)
    return saved ? (JSON.parse(saved) as GameState) : null
  } catch {
    return null
  }
}

function save(state: GameState) {
  try {
    localStorage.setItem(SAVED, JSON.stringify(state))
  } catch {
    // A private window or full storage: the game still works, it just won't survive a refresh.
  }
}
