import { z } from 'zod'

import { lessonById } from './curriculum'
import type { Material } from './types'

/** What the client sends to be judged. */
export const judgeRequestSchema = z.object({
  lessonId: z.string().max(40),
  taskId: z.string().max(40),
  answer: z.string().trim().min(1).max(2000),
})
export type JudgeRequest = z.infer<typeof judgeRequestSchema>

/** What the judge sends back. */
export const judgementSchema = z.object({
  material: z.enum(['straw', 'wood', 'metal']),
  feedback: z.string().max(400),
})
export type Judgement = z.infer<typeof judgementSchema>

export const JUDGE_INSTRUCTIONS = [
  'You judge one piece of a bridge in a team game that teaches a small business team how to build an AI sales agent.',
  'Each piece is one part of the agent. Rate the player\'s answer as a building material:',
  '- metal: specific, concrete and usable as it stands. It shows they understand the principle.',
  '- wood: the right idea, but vague or missing something important.',
  '- straw: lazy, off topic, a one-word answer, or something that would make the agent worse.',
  'Then write feedback: one short question, in warm, plain UK English, that points at what is missing.',
  'Never give the answer, never ask a yes or no question, and never use dashes mid-sentence.',
  'For metal, the feedback can be one short line of praise instead.',
].join('\n')

/** The message the judge reads for one piece. */
export function judgePrompt({ lessonId, taskId, answer }: JudgeRequest): string {
  const lesson = lessonById(lessonId)
  const task = lesson.pieces.find((piece) => piece.id === taskId)
  if (!task) throw new Error(`No piece ${taskId} in lesson ${lessonId}`)
  return [
    `Lesson ${lesson.number}: ${lesson.title}`,
    `The failure the team watched: ${lesson.failure}`,
    `The principle they should reach: ${lesson.principle}`,
    `This piece: ${task.title}`,
    '',
    'The player\'s answer:',
    answer,
  ].join('\n')
}

/**
 * A stand-in judge for when there's no Claude (no key, offline, or a demo that mustn't wobble).
 * It only looks at how much thought went in, so it's predictable on stream.
 */
export function fakeJudge(answer: string): Judgement {
  const words = answer.trim().split(/\s+/).filter(Boolean).length
  const material: Material = words >= 12 ? 'metal' : words >= 5 ? 'wood' : 'straw'
  const feedback = {
    metal: 'Solid. The toddler could tap dance on that.',
    wood: 'Getting there. What would make it specific enough to act on?',
    straw: 'What would a new starter need to know to actually do this?',
  }[material]
  return { material, feedback }
}
