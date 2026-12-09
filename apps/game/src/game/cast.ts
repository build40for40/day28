import cast from '../../../../packages/characters/cast.json'

import { BABIES } from './content'

/** One of the 3D characters drawn in packages/characters, as the bridge shows it. */
export interface Character {
  id: string
  name: string
  maker: string
  weight: 'light' | 'medium' | 'heavy'
  fact: string
  /** The finished image, relative to the game's base path. */
  file: string
}

const WEIGHTS = { 1: 'light', 2: 'medium', 3: 'heavy' } as const

export const CAST: Character[] = cast.map((one) => ({
  id: one.id,
  name: one.name,
  maker: one.maker,
  weight: one.weight as Character['weight'],
  fact: one.fact,
  file: `characters/${one.id}.webp`,
}))

/**
 * Who plays each baby, in queue order: a character of the same weight, taking turns when
 * several share one, so a heavy baby is always something heavy. Falls back to the whole cast.
 */
export const PLAYED_BY: Character[] = BABIES.map((baby, index) => {
  const weight = WEIGHTS[baby.weight as 1 | 2 | 3] ?? 'medium'
  const pool = CAST.filter((one) => one.weight === weight)
  const from = pool.length ? pool : CAST
  const before = BABIES.slice(0, index).filter((other) => other.weight === baby.weight).length
  return from[before % from.length]!
})
