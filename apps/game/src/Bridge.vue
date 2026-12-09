<script setup lang="ts">
import { computed } from 'vue'

import { BABIES, PLANKS } from './game/content'
import { material } from './game/engine'
import type { Game } from './game/engine'

const props = defineProps<{ game: Game; saved?: number | null }>()

const STEP = 516 / PLANKS.length
const WIDTH = STEP - 6
const planks = computed(() =>
  PLANKS.map((plank, index) => {
    const state = props.game.planks[index]!
    const judged = state.verdict !== null
    return {
      name: plank.name,
      nickname: plank.nickname,
      x: 124 + index * STEP,
      kind: judged ? material(state) : 'unbuilt',
      current: index === props.game.plank && !['lobby', 'crossing', 'card'].includes(props.game.phase),
    }
  }),
)
const waiting = computed(() => BABIES.length - (props.saved ?? 0))
</script>

<template>
  <div class="bridge">
    <svg viewBox="0 62 760 168" role="img" aria-label="The bridge: the planks between the queue of babies and their presents">
      <rect class="bank" x="0" y="120" width="120" height="110" />
      <rect class="bank" x="640" y="120" width="120" height="110" />
      <text class="label" x="12" y="146">THE QUEUE</text>
      <text class="label" x="652" y="146">THE PRESENTS</text>
      <circle v-for="n in Math.min(waiting, 4)" :key="n" class="baby" :cx="24 + (n - 1) * 28" cy="104" r="9" />
      <text v-if="saved" class="count" x="700" y="110" text-anchor="middle">{{ saved }}</text>
      <g v-for="(plank, index) in planks" :key="plank.name">
        <rect
          :class="['plank', plank.kind, { current: plank.current }]"
          :x="plank.x"
          y="120"
          :width="WIDTH"
          height="12"
        />
        <text :class="['name', { current: plank.current }]" :x="plank.x + WIDTH / 2" y="84" text-anchor="middle">
          {{ index + 1 }} {{ plank.name }}
        </text>
        <text class="label" :x="plank.x + WIDTH / 2" y="102" text-anchor="middle">{{ plank.nickname }}</text>
        <text class="label" :x="plank.x + WIDTH / 2" y="154" text-anchor="middle">
          {{ plank.kind === 'unbuilt' ? (plank.current ? 'building' : 'not built') : plank.kind }}
        </text>
      </g>
      <path class="net" d="M124 200 Q380 228 636 200" />
      <text class="label" x="380" y="190" text-anchor="middle">the net (no babies are harmed)</text>
    </svg>
  </div>
</template>

<style scoped>
.bridge {
  overflow-x: auto;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 12px;
}
svg {
  display: block;
  width: 100%;
  min-width: 620px;
  height: auto;
}
text {
  font-family: var(--mono);
}
.bank {
  fill: var(--tile);
}
.label {
  fill: var(--muted);
  font-size: 11px;
}
.name {
  fill: var(--sub);
  font-size: 12px;
  font-weight: 700;
}
.name.current {
  fill: var(--text);
}
.count {
  fill: var(--action);
  font-size: 30px;
  font-weight: 800;
}
.baby {
  fill: var(--pink);
}
.plank.metal {
  fill: var(--metal);
}
.plank.wood {
  fill: var(--wood);
}
.plank.straw {
  fill: var(--straw);
}
.plank.hole,
.plank.unbuilt {
  fill: none;
  stroke: var(--edge);
  stroke-width: 2;
  stroke-dasharray: 6 5;
}
.plank.hole {
  stroke: var(--hole);
}
.plank.current {
  stroke: var(--bracket);
}
.net {
  fill: none;
  stroke: var(--bracket);
  stroke-width: 2;
  stroke-dasharray: 3 4;
}
</style>
