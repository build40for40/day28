import { lessonById } from './curriculum'
import type { Gap } from './types'

export interface Level {
  id: string
  title: string
  /** One gap per lesson, in the order the toddler meets them. */
  lessonIds: string[]
}

export const LEVELS: Level[] = [
  {
    id: 'first-steps',
    title: 'First steps to Santa',
    lessonIds: ['job', 'brief', 'knowledge'],
  },
  {
    id: 'the-whole-way',
    title: 'The whole way to Santa',
    lessonIds: ['job', 'brief', 'knowledge', 'tools', 'loop', 'memory', 'guardrails', 'testing', 'improving'],
  },
]

export const DEFAULT_LEVEL_ID = 'first-steps'

export function levelById(id: string): Level {
  const level = LEVELS.find((candidate) => candidate.id === id)
  if (!level) throw new Error(`No level called ${id}`)
  return level
}

export function gapsFor(level: Level): Gap[] {
  return level.lessonIds.map((lessonId) => ({
    lessonId,
    pieces: lessonById(lessonId).pieces.map((task) => ({
      id: `${lessonId}.${task.id}`,
      lessonId,
      taskId: task.id,
      status: 'open' as const,
      claimedBy: null,
      answer: '',
      material: null,
      feedback: '',
      hintsUsed: 0,
    })),
  }))
}
