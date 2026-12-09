<script setup lang="ts">
import { computed } from 'vue'

import { PLAYED_BY } from './game/cast'
import { BABIES, BUILDS, INGREDIENT_INFO } from './game/content'
import { bridge } from './game/engine'
import type { Game } from './game/engine'

const props = defineProps<{
  game: Game
  saved?: number | null
  /** During the crossing: one entry per character that has had its go, true if it got across. */
  fate?: boolean[] | null
}>()

/** The span between the two islands, in SVG units. */
const SPAN = { from: 146, to: 614 }
const DECK = 126
const SIZE = 72
/** Where the game is served, so the character images resolve under /day28/play/. */
const BASE = import.meta.env.BASE_URL

/** The planks appear once Tinsel has run the build: one per ingredient the thing needs or is helped by. */
const planks = computed(() => {
  const built = bridge(props.game)
  const step = (SPAN.to - SPAN.from) / Math.max(1, built.length)
  return built.map((plank, index) => {
    const width = step - 8
    const name = INGREDIENT_INFO[plank.ingredient].name
    return {
      ...plank,
      name,
      x: SPAN.from + 4 + index * step,
      width,
      /** Squeeze a long name into a narrow plank rather than let it spill onto the next. */
      fit: name.length * 6.6 > width - 4 ? width - 4 : undefined,
    }
  })
})
/** What the gap says before there is a bridge. */
const gap = computed(() => {
  if (!props.game.picked) return 'Pick what you are building'
  const name = BUILDS[props.game.build]!.name
  return props.game.phase === 'lobby' ? `Today: ${name}` : `The gap. Build ${name.toLowerCase()} to bridge it`
})

const gone = computed(() => props.fate?.length ?? props.saved ?? 0)
/** Still waiting on the left island, first in line last so it's drawn in front. */
const queue = computed(() =>
  PLAYED_BY.slice(gone.value)
    .slice(0, 3)
    .map((character, place) => ({ character, key: gone.value + place, x: 76 - place * 38 }))
    .reverse(),
)
const waiting = computed(() => BABIES.length - gone.value)
/** Across and celebrating on the right island, the latest arrival in front. */
const across = computed(() => {
  const made = props.fate
    ? props.fate.flatMap((ok, index) => (ok ? [{ character: PLAYED_BY[index]!, key: index }] : []))
    : []
  return made.slice(-3).map((one, place, shown) => ({ ...one, x: 612 + (shown.length - 1 - place) * 38 }))
})
const savedCount = computed(() => props.fate?.filter(Boolean).length ?? props.saved ?? 0)
/** Bounced into the net. No babies are harmed. */
const fell = computed(() => {
  const dropped = props.fate ? props.fate.flatMap((ok, index) => (ok ? [] : [{ character: PLAYED_BY[index]!, key: index }])) : []
  return dropped.slice(-6).map((one, place) => {
    const x = 230 + place * 52
    const t = (x - SPAN.from) / (SPAN.to - SPAN.from)
    /* The net is a curve from 172 at each end to 197 in the middle. */
    return { ...one, x, y: 172 + 100 * t * (1 - t) - 32 }
  })
})
</script>

<template>
  <div class="bridge">
    <svg viewBox="0 40 760 220" role="img" aria-label="The bridge: the planks between the queue of characters and their presents">
      <defs>
        <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#6ccaf7" />
          <stop offset="1" stop-color="#2a7fd0" />
        </linearGradient>
        <linearGradient id="island" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ff8fd6" />
          <stop offset="1" stop-color="#c93a93" />
        </linearGradient>
        <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#c4f25a" />
          <stop offset="1" stop-color="#8cc41f" />
        </linearGradient>
        <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#eef3fc" />
          <stop offset="1" stop-color="#8ea6cf" />
        </linearGradient>
        <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f4bb84" />
          <stop offset="1" stop-color="#b06c33" />
        </linearGradient>
        <linearGradient id="straw" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fdec9a" />
          <stop offset="1" stop-color="#d6ae34" />
        </linearGradient>
        <filter id="lift" x="-20%" y="-40%" width="140%" height="200%">
          <feDropShadow dx="0" dy="4" stdDeviation="2.5" flood-color="#081633" flood-opacity="0.35" />
        </filter>
      </defs>

      <!-- The river, with a lazy wave on top -->
      <path class="water" d="M0 196 Q 95 186 190 196 T 380 196 T 570 196 T 760 196 V 260 H 0 Z" fill="url(#water)" />
      <path class="wave" d="M170 222 q 18 -7 36 0 t 36 0 M470 232 q 18 -7 36 0 t 36 0 M330 246 q 18 -7 36 0 t 36 0" />

      <!-- The net: a bouncy yellow trampoline slung between the islands -->
      <path class="net-under" :d="`M${SPAN.from} 172 Q 380 222 ${SPAN.to} 172`" />
      <path class="net" :d="`M${SPAN.from} 172 Q 380 222 ${SPAN.to} 172`" />
      <text class="water-label" x="380" y="252" text-anchor="middle">the net. Nobody is harmed, they bounce</text>

      <!-- The two islands -->
      <g filter="url(#lift)">
        <rect x="-24" :y="DECK" width="174" height="150" rx="28" fill="url(#island)" />
        <rect x="-24" :y="DECK - 6" width="174" height="24" rx="12" fill="url(#grass)" />
        <rect x="610" :y="DECK" width="174" height="150" rx="28" fill="url(#island)" />
        <rect x="610" :y="DECK - 6" width="174" height="24" rx="12" fill="url(#grass)" />
      </g>
      <rect class="shine" x="-10" :y="DECK - 3" width="140" height="5" rx="2.5" />
      <rect class="shine" x="624" :y="DECK - 3" width="140" height="5" rx="2.5" />

      <!-- Presents piled at the far end -->
      <g class="gift" transform="translate(712 92)">
        <rect width="30" height="26" rx="6" fill="#a6e22e" />
        <rect x="12" width="6" height="26" fill="#ff7fcf" />
        <rect y="8" width="30" height="6" fill="#ff7fcf" />
        <path d="M15 0 q -9 -10 -12 -2 q 3 5 12 2 q 9 -10 12 -2 q -3 5 -12 2" fill="#ffd400" />
      </g>
      <g class="gift" transform="translate(690 106) scale(0.6)">
        <rect width="30" height="26" rx="6" fill="#ffd400" />
        <rect x="12" width="6" height="26" fill="#2e4170" />
        <rect y="8" width="30" height="6" fill="#2e4170" />
      </g>

      <!-- The planks, or the gap before there are any -->
      <template v-if="!planks.length">
        <rect class="ghost" :x="SPAN.from + 4" :y="DECK" :width="SPAN.to - SPAN.from - 8" height="20" rx="10" />
        <g class="pill">
          <rect :x="380 - gap.length * 3.5 - 14" y="88" :width="gap.length * 7 + 28" height="26" rx="13" />
          <text x="380" y="105" text-anchor="middle">{{ gap }}</text>
        </g>
      </template>
      <g v-for="(plank, index) in planks" :key="plank.ingredient">
        <g :class="['plank', plank.material]" :style="{ animationDelay: `${index * -0.3}s` }">
          <template v-if="plank.material === 'hole'">
            <rect class="hole-edge" :x="plank.x" :y="DECK" :width="plank.width" height="20" rx="10" />
          </template>
          <template v-else>
            <rect :x="plank.x" :y="DECK" :width="plank.width" height="22" rx="9" :fill="`url(#${plank.material})`" filter="url(#lift)" />
            <rect class="shine" :x="plank.x + 6" :y="DECK + 3" :width="plank.width - 12" height="4" rx="2" />
            <template v-if="plank.material === 'metal'">
              <circle v-for="side in [8, plank.width - 8]" :key="side" class="rivet" :cx="plank.x + side" :cy="DECK + 14" r="2.2" />
            </template>
            <path
              v-else-if="plank.material === 'wood'"
              class="grain"
              :d="`M${plank.x + 10} ${DECK + 19} q ${plank.width / 4} -4 ${plank.width / 2} 0 t ${plank.width / 2 - 20} 0`"
            />
            <path
              v-else
              class="bristle"
              :d="`M${plank.x + 6} ${DECK + 22} l -3 6 M${plank.x + plank.width / 2} ${DECK + 22} l 2 7 M${plank.x + plank.width - 8} ${DECK + 22} l 3 6`"
            />
          </template>
          <text :class="['material', plank.material]" :x="plank.x + plank.width / 2" :y="DECK + 15" text-anchor="middle">{{ plank.material }}</text>
        </g>
        <g class="badge">
          <circle :cx="plank.x + plank.width / 2" cy="98" r="11" />
          <text :x="plank.x + plank.width / 2" y="102" text-anchor="middle">{{ index + 1 }}</text>
        </g>
        <text class="name" :x="plank.x + plank.width / 2" y="78" text-anchor="middle" :textLength="plank.fit" lengthAdjust="spacingAndGlyphs">
          {{ plank.name }}
        </text>
      </g>

      <!-- Who's waiting, who made it, who's bouncing -->
      <g v-for="one in queue" :key="`q${one.key}`" class="who">
        <title>{{ one.character.name }}, {{ one.character.weight }}</title>
        <ellipse class="shadow" :cx="one.x + SIZE / 2" :cy="DECK + 2" :rx="SIZE / 2.6" ry="4" />
        <image
          class="waddle"
          :style="{ animationDelay: `${one.key * -0.37}s` }"
          :href="BASE + one.character.file"
          :x="one.x"
          :y="DECK - SIZE + 8"
          :width="SIZE"
          :height="SIZE"
        />
      </g>
      <g v-for="one in across" :key="`a${one.key}`" class="who">
        <title>{{ one.character.name }} made it across</title>
        <ellipse class="shadow" :cx="one.x + SIZE / 2" :cy="DECK + 2" :rx="SIZE / 2.6" ry="4" />
        <image class="arrive" :href="BASE + one.character.file" :x="one.x" :y="DECK - SIZE + 8" :width="SIZE" :height="SIZE" />
      </g>
      <g v-for="one in fell" :key="`f${one.key}`" class="who">
        <title>{{ one.character.name }} fell into the net</title>
        <image class="bounce" :style="{ animationDelay: `${one.key * -0.21}s` }" :href="BASE + one.character.file" :x="one.x" :y="one.y" width="40" height="40" />
      </g>

      <g class="pill">
        <rect x="8" y="232" width="104" height="22" rx="11" />
        <text x="60" y="247" text-anchor="middle">{{ waiting }} waiting</text>
      </g>
      <g class="pill">
        <rect x="648" y="232" width="104" height="22" rx="11" />
        <text x="700" y="247" text-anchor="middle">the presents</text>
      </g>
      <g v-if="saved !== null && saved !== undefined" class="count">
        <circle cx="700" cy="196" r="22" />
        <text x="700" y="205" text-anchor="middle">{{ savedCount }}</text>
      </g>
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
.water-label {
  fill: #eaf6ff;
  font-size: 10.5px;
}
.wave {
  fill: none;
  stroke: #eaf6ff;
  stroke-opacity: 0.45;
  stroke-width: 2.5;
  stroke-linecap: round;
}
.net-under {
  fill: none;
  stroke: #b38f00;
  stroke-width: 9;
  stroke-linecap: round;
}
.net {
  fill: none;
  stroke: #ffd400;
  stroke-width: 6;
  stroke-linecap: round;
  stroke-dasharray: 2 7;
}
.shine {
  fill: #fff;
  opacity: 0.45;
}
.ghost {
  fill: var(--tile);
  fill-opacity: 0.6;
  stroke: var(--edge);
  stroke-width: 2.5;
  stroke-dasharray: 8 7;
}
.hole-edge {
  fill: none;
  stroke: var(--hole);
  stroke-width: 2.5;
  stroke-dasharray: 7 6;
}
.rivet {
  fill: #6f86b3;
}
.grain {
  fill: none;
  stroke: #8f5424;
  stroke-opacity: 0.5;
  stroke-width: 1.5;
  stroke-linecap: round;
}
.bristle {
  fill: none;
  stroke: #d6ae34;
  stroke-width: 2;
  stroke-linecap: round;
}
.plank.straw {
  transform-box: fill-box;
  transform-origin: 50% 0;
  animation: sag 1.6s ease-in-out infinite alternate;
}
.pill rect {
  fill: var(--tile);
  stroke: var(--edge);
}
.pill text {
  fill: var(--text);
  font-size: 11.5px;
}
.badge circle {
  fill: var(--action);
}
.badge text {
  fill: var(--action-ink);
  font-size: 12px;
  font-weight: 700;
}
.name {
  fill: var(--text);
  font-size: 11px;
  font-weight: 700;
}
.material {
  font-size: 10px;
  font-weight: 700;
  fill: #081633;
  pointer-events: none;
}
.material.hole {
  fill: var(--hole);
}
.count circle {
  fill: var(--action);
  filter: drop-shadow(0 3px 0 rgb(8 22 51 / 0.35));
}
.count text {
  fill: var(--action-ink);
  font-size: 24px;
  font-weight: 800;
}
.shadow {
  fill: #081633;
  opacity: 0.25;
}
.waddle,
.arrive,
.bounce {
  transform-box: fill-box;
  transform-origin: 50% 100%;
}
.waddle {
  animation: waddle 0.8s ease-in-out infinite alternate;
}
.arrive {
  animation: arrive 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
.bounce {
  animation: bounce 0.9s cubic-bezier(0.34, 1.56, 0.64, 1) infinite alternate;
}
@keyframes waddle {
  from {
    transform: rotate(-5deg);
  }
  to {
    transform: rotate(5deg) translateY(-2px);
  }
}
@keyframes arrive {
  from {
    transform: scale(0.4, 0.4) translateY(10px);
  }
  60% {
    transform: scale(1.1, 0.9);
  }
  to {
    transform: none;
  }
}
@keyframes bounce {
  from {
    transform: translateY(0) scale(1.08, 0.92);
  }
  to {
    transform: translateY(-14px) rotate(8deg);
  }
}
@keyframes sag {
  from {
    transform: translateY(1px) rotate(-1deg);
  }
  to {
    transform: translateY(4px) rotate(1deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .waddle,
  .arrive,
  .bounce,
  .plank.straw {
    animation: none;
  }
}
</style>
