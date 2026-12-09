/** The whole game's shape. Every screen draws from a GameState, and only an Action changes it. */

export type Material = 'straw' | 'wood' | 'metal'

export interface Player {
  id: string
  name: string
  colour: string
}

export type PieceStatus = 'open' | 'claimed' | 'judging' | 'built'

export interface Piece {
  /** `${lessonId}.${taskId}`, unique within a level. */
  id: string
  lessonId: string
  taskId: string
  status: PieceStatus
  claimedBy: string | null
  answer: string
  material: Material | null
  /** The judge's reply: a question back, never the answer. */
  feedback: string
  hintsUsed: number
}

export interface Gap {
  lessonId: string
  pieces: Piece[]
}

export type Phase =
  /** Players take seats and pick names. */
  | 'lobby'
  /** The team builds the pieces of the current gap. */
  | 'building'
  /** The toddler walks across the current gap. Every screen plays the same walk from `crossing`. */
  | 'crossing'
  /** The toddler reached Santa. */
  | 'won'

export interface Crossing {
  gapIndex: number
  /** When the walk started, in ms since the epoch. Screens play the walk from here. */
  startedAt: number
  holds: boolean
  /** Index of the piece the toddler falls through, when it doesn't hold. */
  fallsAt: number | null
}

export interface GameState {
  levelId: string
  phase: Phase
  players: Player[]
  gaps: Gap[]
  /** The gap the team is on now. */
  gapIndex: number
  crossing: Crossing | null
  /** How many times the toddler fell. */
  falls: number
  startedAt: number | null
  finishedAt: number | null
}

export type Action =
  | { type: 'join'; player: Player }
  | { type: 'rename'; playerId: string; name: string }
  | { type: 'start'; at: number }
  | { type: 'claim'; playerId: string; pieceId: string }
  | { type: 'release'; playerId: string; pieceId: string }
  | { type: 'draft'; playerId: string; pieceId: string; answer: string }
  | { type: 'hint'; playerId: string; pieceId: string }
  | { type: 'submit'; playerId: string; pieceId: string }
  | { type: 'judged'; pieceId: string; material: Material; feedback: string }
  | { type: 'cross'; at: number }
  | { type: 'crossed'; at: number }
  | { type: 'reset' }
