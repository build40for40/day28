<script setup lang="ts">
import { computed } from 'vue'

import { lineUp } from './game/cast'
import type { Character } from './game/cast'
import { BUILDS, CROSSERS, INGREDIENT_INFO } from './game/content'
import { bridge } from './game/engine'
import type { Game } from './game/engine'

const props = defineProps<{
  game: Game
  saved?: number | null
  /** During the crossing: one entry per character that has had its go, true if it got across. */
  fate?: boolean[] | null
}>()

/** The span between the two islands, in SVG units. */
const SPAN = { from: 176, to: 584 }
const DECK = 126
/** The slot a character stands in. Each one is drawn at its own scale inside it. */
const SIZE = 66
/** The river's surface, where the rubber rings float. */
const RIVER = 214
/** Where the game is served, so the character images resolve under /day28/play/. */
const BASE = import.meta.env.BASE_URL
/** The six columns across the front of the New York Stock Exchange. */
const COLUMNS = [0, 1, 2, 3, 4, 5].map((column) => 626 + column * 22.8)
/** A few stars on the flag's blue corner, three rows of four. */
const STARS = [0, 1, 2].flatMap((row) => [0, 1, 2, 3].map((star) => [628 + star * 12 + (row % 2) * 6, 76.5 + row * 5]))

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
/** The plank that gives way: the first of the weakest. */
const weakest = computed(() => {
  if (!planks.value.length) return -1
  const lowest = Math.min(...planks.value.map((plank) => plank.grade))
  return planks.value.findIndex((plank) => plank.grade === lowest)
})
/** Once somebody falls, the weakest plank has snapped (a hole was never there to snap). */
const broken = computed(() => !!props.fate?.includes(false) && planks.value[weakest.value]?.material !== 'hole')

/** What the gap says before there is a bridge. */
const gap = computed(() => {
  if (!props.game.picked) return 'Pick what you are building'
  const name = BUILDS[props.game.build]!.name
  return props.game.phase === 'lobby' ? `Today: ${name}` : `The gap. Build ${name.toLowerCase()} to bridge it`
})

const line = computed(() => lineUp(props.game.code, props.game.build))
const gone = computed(() => props.fate?.length ?? props.saved ?? 0)

/** A character drawn at its own scale, standing with its feet at `floor`, centred in a slot at `x`. */
function place(character: Character, x: number, floor: number, slot = SIZE) {
  const size = slot * character.scale
  return { x: x + (slot - size) / 2, y: floor - size, size, middle: x + slot / 2 }
}

/** Still waiting on the left island. First in line stands nearest the bridge and is drawn last, in front. */
const queue = computed(() =>
  line.value
    .slice(gone.value)
    .map((character, spot) => ({ character, key: gone.value + spot, ...place(character, 104 - spot * 24, DECK + 8) }))
    .reverse(),
)
const waiting = computed(() => CROSSERS - gone.value)
/** Across and celebrating on the right island, the latest arrival nearest the bridge. */
const across = computed(() => {
  const made = (props.fate ?? []).flatMap((ok, index) => (ok ? [{ character: line.value[index]!, key: index }] : []))
  return made.map((one, spot) => ({ ...one, ...place(one.character, 596 + (made.length - 1 - spot) * 24, DECK + 8) }))
})
const savedCount = computed(() => props.fate?.filter(Boolean).length ?? props.saved ?? 0)
/** In the river under the plank that gave way, bobbing in rubber rings. Nobody is harmed. */
const fell = computed(() => {
  const dropped = (props.fate ?? []).flatMap((ok, index) => (ok ? [] : [{ character: line.value[index]!, key: index }]))
  const plank = planks.value[weakest.value]
  const centre = plank ? plank.x + plank.width / 2 : (SPAN.from + SPAN.to) / 2
  const slot = 44
  return dropped.map((one, spot) => {
    const x = Math.min(SPAN.to - slot, Math.max(SPAN.from, centre - slot / 2 + (spot - (dropped.length - 1) / 2) * 36))
    return { ...one, ...place(one.character, x, RIVER + 2, slot) }
  })
})
</script>

<template>
  <div class="bridge">
    <svg viewBox="0 40 760 220" role="img" aria-label="The bridge: the planks between the characters waiting and the New York Stock Exchange, where they IPO">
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
        <linearGradient id="stone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fffaf0" />
          <stop offset="1" stop-color="#d8ccb6" />
        </linearGradient>
        <filter id="lift" x="-20%" y="-40%" width="140%" height="200%">
          <feDropShadow dx="0" dy="4" stdDeviation="2.5" flood-color="#081633" flood-opacity="0.35" />
        </filter>
      </defs>

      <!-- The river, with a lazy wave on top -->
      <path class="water" d="M0 196 Q 95 186 190 196 T 380 196 T 570 196 T 760 196 V 260 H 0 Z" fill="url(#water)" />
      <path class="wave" d="M200 236 q 18 -7 36 0 t 36 0 M470 244 q 18 -7 36 0 t 36 0 M330 252 q 18 -7 36 0 t 36 0" />

      <!-- The two islands -->
      <g filter="url(#lift)">
        <rect x="-24" :y="DECK" width="194" height="150" rx="28" fill="url(#island)" />
        <rect x="-24" :y="DECK - 6" width="194" height="24" rx="12" fill="url(#grass)" />
        <rect x="590" :y="DECK" width="194" height="150" rx="28" fill="url(#island)" />
        <rect x="590" :y="DECK - 6" width="194" height="24" rx="12" fill="url(#grass)" />
      </g>
      <rect class="shine" x="-10" :y="DECK - 3" width="160" height="5" rx="2.5" />
      <rect class="shine" x="604" :y="DECK - 3" width="160" height="5" rx="2.5" />

      <!-- The New York Stock Exchange on the far island: whoever crosses gets to IPO -->
      <g class="nyse" filter="url(#lift)">
        <!-- The recess behind the columns, with the listing-day flag -->
        <rect x="618" y="69" width="130" height="38" fill="#b9ab93" />
        <rect x="622" y="72" width="122" height="33" fill="#f7f3ea" />
        <rect v-for="stripe in [0, 2, 4, 6]" :key="stripe" x="622" :y="72 + stripe * 4.72" width="122" height="4.72" fill="#e2394f" />
        <rect x="622" y="72" width="50" height="18.9" fill="#2b4aa3" />
        <circle v-for="star in STARS" :key="star.join()" class="star" :cx="star[0]" :cy="star[1]" r="1.3" />
        <!-- Six columns, each with a capital and a base -->
        <g v-for="column in COLUMNS" :key="column">
          <rect :x="column - 4.5" y="71" width="9" height="34" rx="3" fill="url(#stone)" />
          <rect :x="column - 6.5" y="67.5" width="13" height="4.5" rx="1.5" fill="url(#stone)" />
          <rect :x="column - 6" y="101.5" width="12" height="4" rx="1.5" fill="url(#stone)" />
          <rect class="shine" :x="column - 3" y="73" width="2" height="28" rx="1" />
        </g>
        <!-- The frieze and the pediment, with the opening bell inside -->
        <rect x="612" y="57" width="142" height="12" rx="3" fill="url(#stone)" />
        <text class="frieze" x="683" y="65.6" text-anchor="middle">NEW YORK STOCK EXCHANGE</text>
        <path d="M612 56 L683 44 L754 56 Z" fill="url(#stone)" stroke="#efe6d6" stroke-width="4" stroke-linejoin="round" />
        <path d="M630 54.5 L683 46.5 L736 54.5 Z" fill="#d8ccb6" />
        <g :key="`bell${savedCount}`" :class="['bell', { ring: savedCount > 0 }]">
          <path d="M679.6 54 q 0 -6 3.4 -6 q 3.4 0 3.4 6 Z" fill="#ffd400" />
          <circle cx="683" cy="54.8" r="1" fill="#b38f00" />
        </g>
        <!-- The steps up from the grass -->
        <rect x="614" y="105" width="138" height="8" rx="3" fill="url(#stone)" />
        <rect x="607" y="112" width="152" height="9" rx="3" fill="url(#stone)" />
        <rect class="shine" x="620" y="106" width="126" height="2" rx="1" />
        <rect class="shine" x="613" y="113" width="140" height="2" rx="1" />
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
        <g :class="['plank', plank.material, { snapped: broken && index === weakest }]" role="img" :aria-label="`${plank.name}: ${plank.material}`" :style="{ animationDelay: `${index * -0.3}s` }">
          <template v-if="plank.material === 'hole'">
            <rect class="hole-edge" :x="plank.x" :y="DECK" :width="plank.width" height="20" rx="10" />
          </template>
          <template v-else-if="broken && index === weakest">
            <!-- Snapped in the middle: each half hangs from its end -->
            <g :transform="`rotate(38 ${plank.x} ${DECK + 4})`">
              <rect :x="plank.x" :y="DECK" :width="plank.width / 2 - 2" height="22" rx="7" :fill="`url(#${plank.material})`" filter="url(#lift)" />
              <path class="crack" :d="`M${plank.x + plank.width / 2 - 2} ${DECK} l -5 7 l 5 6 l -4 9`" />
            </g>
            <g :transform="`rotate(-38 ${plank.x + plank.width} ${DECK + 4})`">
              <rect :x="plank.x + plank.width / 2 + 2" :y="DECK" :width="plank.width / 2 - 2" height="22" rx="7" :fill="`url(#${plank.material})`" filter="url(#lift)" />
            </g>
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
        </g>
        <g class="badge">
          <circle :cx="plank.x + plank.width / 2" cy="98" r="11" />
          <text :x="plank.x + plank.width / 2" y="102" text-anchor="middle">{{ index + 1 }}</text>
        </g>
        <text class="name" :x="plank.x + plank.width / 2" y="78" text-anchor="middle" :textLength="plank.fit" lengthAdjust="spacingAndGlyphs">
          {{ plank.name }}
        </text>
      </g>

      <!-- Who's waiting, who made it, who's in the river -->
      <g v-for="one in queue" :key="`q${one.key}`" class="who">
        <title>{{ one.character.name }}, waiting</title>
        <ellipse class="shadow" :cx="one.middle" :cy="DECK + 4" :rx="one.size / 2.8" ry="4" />
        <image
          class="waddle"
          :style="{ animationDelay: `${one.key * -0.37}s` }"
          :href="BASE + one.character.file"
          :x="one.x"
          :y="one.y"
          :width="one.size"
          :height="one.size"
          preserveAspectRatio="xMidYMax meet"
        />
      </g>
      <g v-for="one in across" :key="`a${one.key}`" class="who">
        <title>{{ one.character.name }} made it across</title>
        <ellipse class="shadow" :cx="one.middle" :cy="DECK + 4" :rx="one.size / 2.8" ry="4" />
        <image
          class="arrive"
          :href="BASE + one.character.file"
          :x="one.x"
          :y="one.y"
          :width="one.size"
          :height="one.size"
          preserveAspectRatio="xMidYMax meet"
        />
      </g>
      <g v-for="one in fell" :key="`f${one.key}`" class="who splash">
        <title>{{ one.character.name }} fell in the river</title>
        <g class="bob" :style="{ animationDelay: `${one.key * -0.29}s` }">
          <ellipse class="ring-back" :cx="one.middle" :cy="RIVER - 2" rx="22" ry="7" />
          <image
            :href="BASE + one.character.file"
            :x="one.x"
            :y="one.y"
            :width="one.size"
            :height="one.size"
            preserveAspectRatio="xMidYMax meet"
          />
          <path class="ring-front" :d="`M${one.middle - 22} ${RIVER - 2} a 22 7 0 0 0 44 0`" />
        </g>
      </g>

      <g class="pill">
        <rect x="8" y="232" width="104" height="22" rx="11" />
        <text x="60" y="247" text-anchor="middle">{{ waiting }} waiting</text>
      </g>
      <g class="pill">
        <rect x="642" y="232" width="116" height="22" rx="11" />
        <text x="700" y="247" text-anchor="middle">IPO at the NYSE</text>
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
.wave {
  fill: none;
  stroke: #eaf6ff;
  stroke-opacity: 0.45;
  stroke-width: 2.5;
  stroke-linecap: round;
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
.waddle {
  animation: waddle 0.8s ease-in-out infinite alternate;
}
.arrive {
  animation: arrive 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
.ring-back,
.ring-front {
  fill: none;
  stroke-width: 7;
  stroke-linecap: round;
}
.ring-back {
  stroke: #ff5a6e;
}
.ring-front {
  stroke: #fff7fa;
  stroke-dasharray: 9 9;
}
.star {
  fill: #fff;
}
.frieze {
  fill: #6b5d45;
  font-size: 6.4px;
  font-weight: 700;
  letter-spacing: 0.5px;
}
/* The opening bell rings each time someone lists */
.bell {
  transform-box: fill-box;
  transform-origin: 50% 0;
}
.bell.ring {
  animation: ring 0.25s ease-in-out 6 alternate;
}
@keyframes ring {
  from {
    transform: rotate(-22deg);
  }
  to {
    transform: rotate(22deg);
  }
}
.crack {
  fill: none;
  stroke: #081633;
  stroke-opacity: 0.5;
  stroke-width: 1.5;
}
.plank.snapped {
  animation: none;
}
.splash {
  transform-box: fill-box;
  animation: splash 0.7s cubic-bezier(0.55, 0, 0.6, 1.4) both;
}
.bob {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  animation: bob 1.4s ease-in-out infinite alternate;
}
@keyframes splash {
  from {
    transform: translateY(-90px);
    opacity: 0.6;
  }
  to {
    transform: none;
    opacity: 1;
  }
}
@keyframes bob {
  from {
    transform: translateY(-2px) rotate(-4deg);
  }
  to {
    transform: translateY(2px) rotate(4deg);
  }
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
  .splash,
  .bob,
  .bell.ring,
  .plank.straw {
    animation: none;
  }
}
</style>
