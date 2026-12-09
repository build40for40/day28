import type { GameState, Material } from './types'

/** Better ideas build stronger bridges, and stronger bridges score more. */
export const MATERIAL_POINTS: Record<Material, number> = { straw: 1, wood: 3, metal: 5 }
/** More hints, fewer points. */
export const HINT_COST = 1
/** Every fall costs the team. */
export const FALL_COST = 2

export function score(state: GameState): number {
  let total = 0
  for (const gap of state.gaps) {
    for (const piece of gap.pieces) {
      if (piece.material) total += MATERIAL_POINTS[piece.material]
      total -= piece.hintsUsed * HINT_COST
    }
  }
  return Math.max(0, total - state.falls * FALL_COST)
}
