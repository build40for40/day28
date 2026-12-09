import type { Gap, Material } from './types'

/**
 * The toddler's walk is deterministic: the same gap always gives the same walk, so every screen
 * can play it from a shared start time and agree on what happened without sending positions.
 */

/** A piece holds the toddler if it's wood or metal. Straw, or nothing, gives way. */
export const HOLDS: Record<Material, boolean> = { straw: false, wood: true, metal: true }

export function outcome(gap: Gap): { holds: boolean; fallsAt: number | null } {
  const weak = gap.pieces.findIndex((piece) => !piece.material || !HOLDS[piece.material])
  return weak === -1 ? { holds: true, fallsAt: null } : { holds: false, fallsAt: weak }
}

/** How long the walk across one gap takes, in ms. */
export const WALK_MS = 4000
/** How long the fall takes after the toddler steps on a weak piece. */
export const FALL_MS = 1200

export interface ToddlerPose {
  /** 0 is the near edge of the gap, 1 the far edge. */
  x: number
  /** 0 is on the bridge, 1 is at the bottom of the hole. */
  drop: number
  done: boolean
}

/** Where the toddler is `elapsed` ms into the walk across a gap of `pieceCount` pieces. */
export function toddlerAt(elapsed: number, pieceCount: number, fallsAt: number | null): ToddlerPose {
  const t = Math.max(0, elapsed)
  if (fallsAt === null) {
    const x = Math.min(1, t / WALK_MS)
    return { x, drop: 0, done: x >= 1 }
  }
  const stopX = (fallsAt + 0.5) / pieceCount
  const stopAt = stopX * WALK_MS
  if (t < stopAt) return { x: t / WALK_MS, drop: 0, done: false }
  const drop = Math.min(1, (t - stopAt) / FALL_MS)
  return { x: stopX, drop, done: drop >= 1 }
}

/** How long the whole crossing animation lasts. */
export function crossingMs(pieceCount: number, fallsAt: number | null): number {
  if (fallsAt === null) return WALK_MS
  return ((fallsAt + 0.5) / pieceCount) * WALK_MS + FALL_MS
}
