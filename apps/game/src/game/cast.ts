import cast from '../../../../packages/characters/cast.json'

import { CROSSERS } from './content'

/** One of the 3D characters drawn in packages/characters, as the bridge shows it. */
export interface Character {
  id: string
  name: string
  maker: string
  fact: string
  /** How big it stands next to the others, 1 being the full slot. Images are trimmed, so round ones fill more of it. */
  scale: number
  /** The finished image, relative to the game's base path. */
  file: string
}

export const CAST: Character[] = cast.map((one) => ({
  id: one.id,
  name: one.name,
  maker: one.maker,
  fact: one.fact,
  scale: 'scale' in one && typeof one.scale === 'number' ? one.scale : 1,
  file: `characters/${one.id}.webp`,
}))

/** A small seeded random number generator, so the screen and every phone agree on the order. */
function seeded(text: string): () => number {
  let seed = 2166136261
  for (const char of text) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619)
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * The characters who cross this game, in queue order: the cast shuffled, the same for everyone
 * in the room, and different when the team plays another. Repeats only if the cast is smaller.
 */
export function lineUp(code: string, build: number): Character[] {
  const random = seeded(`${code}:${build}`)
  const shuffled = [...CAST]
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    ;[shuffled[index], shuffled[other]] = [shuffled[other]!, shuffled[index]!]
  }
  return Array.from({ length: CROSSERS }, (_, place) => shuffled[place % shuffled.length]!)
}
