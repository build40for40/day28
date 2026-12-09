<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import { toddlerAt, type GameState, type Material } from '@day28/game'

/**
 * The current gap, its bridge pieces and the toddler. While the team is crossing, every screen
 * plays the same walk from `state.crossing.startedAt`, so nobody has to send positions.
 */
const props = defineProps<{ state: GameState }>()

const W = 1000
const H = 320
const GROUND = 220
const GAP_START = 220
const GAP_END = 780

const FILL: Record<Material, string> = { straw: 'var(--straw)', wood: 'var(--wood)', metal: 'var(--metal)' }

const gap = computed(() => props.state.gaps[props.state.crossing?.gapIndex ?? props.state.gapIndex]!)
const pieceWidth = computed(() => (GAP_END - GAP_START) / gap.value.pieces.length)

const now = ref(Date.now())
let frame = 0
function tick() {
  now.value = Date.now()
  frame = requestAnimationFrame(tick)
}
watch(
  () => props.state.phase === 'crossing',
  (crossing) => {
    cancelAnimationFrame(frame)
    if (crossing) tick()
  },
  { immediate: true },
)
onBeforeUnmount(() => cancelAnimationFrame(frame))

const toddler = computed(() => {
  const { crossing } = props.state
  if (props.state.phase === 'won') return { x: W - 150, y: GROUND, fell: false }
  if (!crossing) return { x: GAP_START - 40, y: GROUND, fell: false }
  const pose = toddlerAt(now.value - crossing.startedAt, gap.value.pieces.length, crossing.fallsAt)
  return {
    x: GAP_START + pose.x * (GAP_END - GAP_START),
    y: GROUND + pose.drop * (H - GROUND + 40),
    fell: pose.drop > 0,
  }
})

/** The piece the toddler is falling through gives way as it drops. */
function brokenPiece(index: number) {
  return props.state.crossing?.fallsAt === index && toddler.value.fell
}
</script>

<template>
  <svg class="bridge" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="`The bridge over gap ${state.gapIndex + 1}`">
    <defs>
      <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="#0b1530" />
        <stop offset="1" stop-color="#25407a" />
      </linearGradient>
    </defs>
    <rect :width="W" :height="H" fill="url(#sky)" />
    <g fill="white" opacity="0.7">
      <circle v-for="n in 24" :key="n" :cx="(n * 137) % W" :cy="(n * 59) % 180" :r="n % 3 === 0 ? 2 : 1.2" />
    </g>

    <!-- Snowy cliffs either side of the hole -->
    <rect x="0" :y="GROUND" :width="GAP_START" :height="H - GROUND" fill="#e9f0fa" />
    <rect :x="GAP_END" :y="GROUND" :width="W - GAP_END" :height="H - GROUND" fill="#e9f0fa" />

    <!-- The bridge pieces -->
    <g v-for="(piece, index) in gap.pieces" :key="piece.id">
      <rect
        v-if="piece.material && !brokenPiece(index)"
        :x="GAP_START + index * pieceWidth + 2"
        :y="GROUND - 4"
        :width="pieceWidth - 4"
        height="18"
        rx="3"
        :fill="FILL[piece.material]"
      />
      <rect
        v-else
        :x="GAP_START + index * pieceWidth + 2"
        :y="GROUND - 4"
        :width="pieceWidth - 4"
        height="18"
        rx="3"
        fill="none"
        stroke="#ffffff66"
        stroke-dasharray="6 6"
      />
    </g>

    <!-- Santa waits at the end -->
    <text :x="W - 110" :y="GROUND - 8" font-size="64">🎅</text>
    <text :x="toddler.x - 22" :y="toddler.y - 6" font-size="44">👶</text>
  </svg>
</template>

<style scoped>
.bridge {
  display: block;
  width: 100%;
  height: auto;
  border-radius: var(--radius);
}
</style>
