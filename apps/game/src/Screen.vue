<script setup lang="ts">
import { computed } from 'vue'

import Bridge from './Bridge.vue'
import Matrix from './Matrix.vue'
import {
  BABIES,
  BRIEFING,
  BUILDS,
  HINT_COST,
  HOW_A_ROUND_WORKS,
  INGREDIENTS,
  INGREDIENT_INFO,
  MATERIAL_NAMES,
  MISSION,
  WIN_AT,
} from './game/content'
import { crossing, current, material, outcome, owner, slots } from './game/engine'
import { countdown, storage, useRoom } from './room'

const props = defineProps<{ code: string }>()
const { view, error, now, send } = useRoom(props.code)
const hostKey = storage.get(`day28-host-${props.code}`)

const game = computed(() => view.value?.game ?? null)
const build = computed(() => (game.value ? BUILDS[game.value.build]! : null))
const state = computed(() => (game.value ? current(game.value) : null))
const timer = computed(() => (game.value ? countdown(game.value.phaseEndsAt, now.value) : ''))
const joinAt = `${location.host}${import.meta.env.BASE_URL}`.replace(/\/$/, '')

const host = (action: 'start' | 'next' | 'hint') => send('host', { hostKey, do: action })

/** The cards on the plank, with who played each one. */
const onPlank = computed(() => {
  if (!game.value || !build.value || !state.value) return []
  return state.value.played.map((id) => {
    const card = build.value!.cards.find((candidate) => candidate.id === id)!
    return { ...card, by: owner(game.value!, game.value!.build, id)?.name ?? 'Somebody' }
  })
})
const room = computed(() => (game.value ? slots(game.value.build) : 0))
const ran = computed(() => (game.value && state.value ? outcome(game.value.build, state.value.played) : null))
/** How many columns of the matrix the team has earned so far. */
const columns = computed(() => {
  if (!game.value) return 0
  if (game.value.phase === 'crossing' || game.value.phase === 'card') return BUILDS.length
  return game.value.build + (game.value.phase === 'result' ? 1 : 0)
})
const needed = computed(() => (build.value ? INGREDIENTS.filter((key) => build.value!.recipe[key] === 'need') : []))

const result = computed(() => (game.value ? crossing(game.value) : null))
/** How many babies have had their go, one every second and a half. */
const revealed = computed(() => {
  if (!game.value || game.value.phase === 'card') return BABIES.length
  if (game.value.phase !== 'crossing') return 0
  return Math.min(BABIES.length, Math.floor((now.value - game.value.phaseStartedAt) / 1500))
})
const savedSoFar = computed(() => result.value?.across.slice(0, revealed.value).filter(Boolean).length ?? 0)

const nextLabel = computed(() => {
  switch (game.value?.phase) {
    case 'mission':
      return 'We get it. Start round 1'
    case 'learn':
      return 'Deal the cards'
    case 'build':
      return 'Run it'
    case 'result':
      return game.value.build < BUILDS.length - 1 ? 'Next round' : 'Send the babies across'
    case 'crossing':
      return 'Show what we learned'
    default:
      return ''
  }
})
const MARK = { good: '✓', bonus: '+', missing: '✗', trap: '✗', wrong: '✗' } as const
</script>

<template>
  <main class="screen stack">
    <header class="row top">
      <div class="logo"><span class="a">40</span><span class="b">(</span><span class="c">40</span><span class="b">)</span></div>
      <div class="join">
        Join at <strong>{{ joinAt }}</strong> with code <strong class="code">{{ code }}</strong>
      </div>
      <div v-if="timer" class="timer" aria-live="off">{{ timer }}</div>
    </header>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="!game && !error" class="muted">Opening the room.</p>

    <template v-if="game && build && state">
      <Bridge :game="game" :saved="game.phase === 'crossing' || game.phase === 'card' ? savedSoFar : null" />

      <section v-if="game.phase === 'lobby'" class="panel stack">
        <h1>Get the babies across the bridge</h1>
        <p><strong>The mission:</strong> {{ MISSION }}</p>
        <h3>On the team ({{ game.players.length }} of 4)</h3>
        <p v-if="!game.players.length" class="muted">Nobody yet. Open the link above on your phone.</p>
        <div class="row">
          <span v-for="player in game.players" :key="player.id" class="chip">{{ player.name }}</span>
        </div>
        <p class="muted small">Fewer than four? The cards get shared out, so even one brave soul can play.</p>
      </section>

      <section v-else-if="game.phase === 'mission'" class="panel stack">
        <h3>Before we start</h3>
        <div v-for="item in BRIEFING" :key="item.title" class="brief">
          <h2>{{ item.title }}</h2>
          <p class="big">{{ item.text }}</p>
        </div>
        <h3>The six ingredients. Everything in AI is made of these</h3>
        <ul class="legend">
          <li v-for="key in INGREDIENTS" :key="key">
            <span :class="['tag', key]">{{ INGREDIENT_INFO[key].name }}</span>
            <span>{{ INGREDIENT_INFO[key].plain }}</span>
          </li>
        </ul>
        <h3>How a round works</h3>
        <ol class="steps">
          <li v-for="step in HOW_A_ROUND_WORKS" :key="step">{{ step }}</li>
        </ol>
      </section>

      <section v-else-if="game.phase === 'learn'" class="panel stack">
        <h3>Round {{ game.build + 1 }} of {{ BUILDS.length }}. Somebody at work says</h3>
        <h1 class="quote">{{ build.claim }}</h1>
        <p class="big">{{ build.means }}</p>
        <p><strong>Tonight's job:</strong> {{ build.job }}</p>
        <p class="muted">Which of the six ingredients does that really need? Talk about it. The cards come next.</p>
        <ul class="legend compact">
          <li v-for="key in INGREDIENTS" :key="key">
            <span :class="['tag', key]">{{ INGREDIENT_INFO[key].name }}</span>
            <span>{{ INGREDIENT_INFO[key].plain }}</span>
          </li>
        </ul>
      </section>

      <section v-else-if="game.phase === 'build'" class="panel stack">
        <h3>Round {{ game.build + 1 }} of {{ BUILDS.length }}. Build it</h3>
        <h1 class="quote">{{ build.claim }}</h1>
        <p><strong>Tonight's job:</strong> {{ build.job }}</p>
        <p class="muted">
          Tap cards on your phone to put them on the plank. Tap again to take them back. Watch for traps, and for ingredients
          this thing can't use.
        </p>
        <h3>On the plank ({{ onPlank.length }} of {{ room }} slots)</h3>
        <ul class="played">
          <li v-for="card in onPlank" :key="card.id">
            <span :class="['tag', card.ingredient]">{{ INGREDIENT_INFO[card.ingredient].name }}</span>
            <strong>{{ card.text }}</strong>
            <span class="muted small">{{ card.by }}</span>
          </li>
          <li v-for="n in Math.max(0, room - onPlank.length)" :key="`empty-${n}`" class="empty">An empty slot</li>
        </ul>
        <p v-if="state.hint" class="hint">
          <strong>The recipe (cost {{ HINT_COST }} points):</strong> this needs
          <span v-for="key in needed" :key="key" :class="['tag', key]">{{ INGREDIENT_INFO[key].name }}</span>
        </p>
      </section>

      <section v-else-if="game.phase === 'result' && ran" class="panel stack">
        <h3>Round {{ game.build + 1 }} of {{ BUILDS.length }}. Tinsel ran it</h3>
        <h1>
          {{ MATERIAL_NAMES[material(game, game.build)] }}.
          <span :class="['chip', material(game, game.build)]">{{ ran.grade }} of 3</span>
        </h1>
        <ul class="ticks">
          <li v-for="(line, index) in ran.lines" :key="index">
            <span :class="line.kind === 'good' || line.kind === 'bonus' ? 'done' : 'error'">{{ MARK[line.kind] }}</span>
            <span :class="['tag', line.ingredient]">{{ INGREDIENT_INFO[line.ingredient].name }}</span>
            <span>
              <strong v-if="line.card">{{ line.card }}. </strong>{{ line.text }}
            </span>
          </li>
        </ul>
        <p v-if="!state.played.length" class="muted">Nothing was on the plank, so nothing got built.</p>
        <p class="lesson"><strong>{{ build.name }}:</strong> {{ build.lesson }}</p>
      </section>

      <section v-else-if="(game.phase === 'crossing' || game.phase === 'card') && result" class="panel stack">
        <template v-if="game.phase === 'crossing'">
          <h3>The crossing</h3>
          <ol class="babies">
            <li v-for="(baby, index) in BABIES" :key="baby.name" :class="{ waiting: index >= revealed }">
              <span class="dot" :class="index < revealed ? (result.across[index] ? 'done' : 'error') : 'muted'">
                {{ index < revealed ? (result.across[index] ? '✓' : '✗') : '·' }}
              </span>
              <strong>{{ baby.name }}</strong>
              <span class="muted">{{ baby.lead }}</span>
            </li>
          </ol>
        </template>
        <template v-if="revealed >= BABIES.length">
          <h1>{{ result.won ? 'You did it.' : 'Not this time.' }} {{ result.saved }} of {{ BABIES.length }} across.</h1>
          <p>
            <strong>{{ result.score }} points:</strong> {{ result.saved }} babies at 10 each, plus {{ result.bonus }} for nice
            touches, minus {{ result.hintCost }} for hints. You needed {{ WIN_AT }} across to win.
          </p>
          <p v-if="result.saved < BABIES.length">
            The weakest plank was <strong>{{ result.weakestPlank + 1 }}, {{ BUILDS[result.weakestPlank]!.name }}</strong>. A
            bridge is only as strong as that one.
          </p>
        </template>
        <div v-if="game.phase === 'card'" class="stack">
          <h3>What you take back to your desk</h3>
          <p class="muted">Next time somebody says one of these at work, this is what they mean.</p>
          <ul class="lessons">
            <li v-for="(item, index) in BUILDS" :key="item.name">
              <span :class="['chip', material(game, index)]">{{ material(game, index) }}</span>
              <span><strong>"{{ item.claim }}"</strong> {{ item.lesson }}</span>
            </li>
          </ul>
        </div>
      </section>

      <section v-if="columns > 0 && game.phase !== 'build' && game.phase !== 'learn'" class="panel stack">
        <h3>The recipe matrix{{ columns < BUILDS.length ? `, ${columns} of ${BUILDS.length} so far` : '' }}</h3>
        <Matrix :columns="columns" />
      </section>

      <footer v-if="hostKey" class="row controls">
        <button v-if="game.phase === 'lobby'" class="go" :disabled="!game.players.length" @click="host('start')">
          Start the game
        </button>
        <button v-if="nextLabel" class="go" @click="host('next')">{{ nextLabel }}</button>
        <button v-if="game.phase === 'build' && !state.hint" @click="host('hint')">
          Show the recipe (costs {{ HINT_COST }} points)
        </button>
      </footer>
      <p v-else class="muted small">This screen is watching. The screen that started the game has the buttons.</p>
    </template>
  </main>
</template>

<style scoped>
.screen {
  max-width: 980px;
  margin: 0 auto;
  padding: 20px 16px 48px;
}
.top {
  justify-content: space-between;
}
.code {
  color: var(--action);
  font-size: 1.5rem;
  letter-spacing: 0.15em;
}
.timer {
  font-size: 2rem;
  font-weight: 800;
  color: var(--text);
  font-variant-numeric: tabular-nums;
}
.legend,
.played,
.ticks,
.babies,
.lessons {
  list-style: none;
  padding: 0;
  margin: 0;
}
.legend li,
.played li,
.ticks li,
.babies li,
.lessons li {
  display: grid;
  gap: 4px 12px;
  padding: 8px 0;
  border-top: 1px solid var(--line);
  align-items: baseline;
}
.legend li {
  grid-template-columns: 8.5rem minmax(0, 1fr);
}
.legend.compact li {
  padding: 4px 0;
  border-top: 0;
  font-size: 0.9rem;
}
.played li {
  grid-template-columns: 8.5rem minmax(0, 1fr) auto;
}
.played li.empty {
  grid-template-columns: minmax(0, 1fr);
  color: var(--muted);
  border: 1px dashed var(--edge);
  border-radius: 8px;
  padding: 8px 12px;
  margin-top: 6px;
}
.ticks li {
  grid-template-columns: 1.5rem 8.5rem minmax(0, 1fr);
}
.babies li {
  grid-template-columns: 1.5rem minmax(0, 11rem) minmax(0, 1fr);
}
.lessons li {
  grid-template-columns: 4.5rem minmax(0, 1fr);
}
.big {
  font-size: 1.15rem;
  color: var(--text);
}
.steps {
  margin: 0;
  padding-left: 1.4rem;
  color: var(--text);
}
.steps li + li {
  margin-top: 6px;
}
.babies li.waiting {
  opacity: 0.45;
}
.done {
  color: var(--good);
  font-weight: 700;
}
.hint .tag {
  margin-left: 6px;
}
.lesson {
  border-left: 3px solid var(--bracket);
  padding-left: 12px;
  font-size: 1.05rem;
  color: var(--text);
}
.controls {
  position: sticky;
  bottom: 0;
  background: var(--bg);
  padding: 12px 0;
  border-top: 1px solid var(--line);
}
@media (max-width: 560px) {
  .legend li,
  .played li,
  .lessons li {
    grid-template-columns: minmax(0, 1fr);
  }
  .ticks li {
    grid-template-columns: 1.5rem minmax(0, 1fr);
  }
  .ticks li > :last-child {
    grid-column: 2;
  }
  .babies li {
    grid-template-columns: 1.5rem minmax(0, 1fr);
  }
}
</style>
