<script setup lang="ts">
import { computed } from 'vue'

import Bridge from './Bridge.vue'
import Matrix from './Matrix.vue'
import {
  CROSSERS,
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
import { lineUp } from './game/cast'
import { bridge, crossing, current, maker, material, outcome, pieceText } from './game/engine'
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
const pick = (which: number | 'draw') => send('host', { hostKey, do: 'pick', which })

/** The build so far: one row per ingredient, with who is making it and what they put in. */
const rows = computed(() => {
  if (!game.value || !state.value) return []
  const index = game.value.build
  return INGREDIENTS.map((ingredient) => ({
    ingredient,
    by: maker(game.value!, index, ingredient)?.name ?? 'Somebody',
    text: pieceText(index, state.value!.pieces[ingredient]),
    own: !!state.value!.pieces[ingredient]?.own?.trim(),
  }))
})
/** Who has said they are done with the solo. */
const doneNames = computed(() =>
  (game.value?.players ?? []).filter((player) => state.value?.ready?.includes(player.id)).map((player) => player.name),
)

const ran = computed(() => (game.value && state.value ? outcome(game.value.build, state.value.pieces) : null))
/** The planks Tinsel's build made, once it has run. */
const planks = computed(() => (game.value ? bridge(game.value) : []))
const needed = computed(() => (build.value ? INGREDIENTS.filter((key) => build.value!.recipe[key] === 'need') : []))

const result = computed(() => (game.value ? crossing(game.value) : null))
/** Who's crossing this game, in order. */
const line = computed(() => (game.value ? lineUp(game.value.code, game.value.build) : []))
/** How many characters have had their go, one every second and a half. */
const revealed = computed(() => {
  if (!game.value || game.value.phase === 'card') return CROSSERS
  if (game.value.phase !== 'crossing') return 0
  return Math.min(CROSSERS, Math.floor((now.value - game.value.phaseStartedAt) / 1500))
})
const savedSoFar = computed(() => result.value?.across.slice(0, revealed.value).filter(Boolean).length ?? 0)

const nextLabel = computed(() => {
  switch (game.value?.phase) {
    case 'mission':
      return "We get it. Let's go"
    case 'learn':
      return 'Start the solo'
    case 'solo':
      return 'Show everyone the build'
    case 'collab':
      return 'Lock it and run it'
    case 'result':
      return 'Send them across'
    case 'crossing':
      return 'Show what we learned'
    case 'card':
      return 'Play another'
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
      <Bridge
        :game="game"
        :saved="game.phase === 'crossing' || game.phase === 'card' ? savedSoFar : null"
        :fate="(game.phase === 'crossing' || game.phase === 'card') && result ? result.across.slice(0, revealed) : null"
      />

      <section v-if="game.phase === 'lobby'" class="panel stack">
        <h1>Get the babies across the bridge</h1>
        <p><strong>The mission:</strong> {{ MISSION }}</p>
        <h3>What are we building today? Pick one to start</h3>
        <div class="picks">
          <button
            v-for="(item, index) in BUILDS"
            :key="item.name"
            :class="['pick', { on: game.picked && game.build === index }]"
            :aria-pressed="game.picked && game.build === index"
            :disabled="!hostKey"
            @click="pick(index)"
          >
            <strong>{{ item.name }}</strong>
            <span class="small">"{{ item.claim }}"</span>
          </button>
          <button class="pick draw" :disabled="!hostKey" @click="pick('draw')">
            <strong>Surprise us</strong>
            <span class="small">Draw one at random</span>
          </button>
        </div>
        <p v-if="game.picked" class="big">
          {{ game.drawn ? 'The draw says' : "You're building" }}: <strong>{{ build.name }}</strong>.
        </p>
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
        <h3>Today, somebody at work says</h3>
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

      <section v-else-if="game.phase === 'solo'" class="panel stack">
        <h3>Solo: make your piece</h3>
        <h1 class="quote">{{ build.claim }}</h1>
        <p><strong>Tonight's job:</strong> {{ build.job }}</p>
        <p class="muted">
          Everyone makes their own ingredients on their phone, in secret. Pick a card, write your own line, or leave it out if
          this thing can't use it.
        </p>
        <ul class="played">
          <li v-for="row in rows" :key="row.ingredient">
            <span :class="['tag', row.ingredient]">{{ INGREDIENT_INFO[row.ingredient].name }}</span>
            <strong>{{ row.by }}</strong>
            <span :class="row.text ? 'done' : 'muted'">{{ row.text ? 'has made it' : 'nothing yet' }}</span>
          </li>
        </ul>
        <p>
          <strong>Done: {{ doneNames.length }} of {{ game.players.length }}.</strong>
          {{ doneNames.join(', ') }}
          <span class="muted">When everyone taps "I'm done" the build goes up early.</span>
        </p>
      </section>

      <section v-else-if="game.phase === 'collab'" class="panel stack">
        <h3>Together: this is what you built</h3>
        <h1 class="quote">{{ build.claim }}</h1>
        <p><strong>Tonight's job:</strong> {{ build.job }}</p>
        <p class="muted">
          Read it as Tinsel would. Is anything vague? Is anything in here that this thing can't use? Whoever made a piece can
          still change it or take it out on their phone.
        </p>
        <ul class="played">
          <li v-for="row in rows" :key="row.ingredient" :class="{ out: !row.text }">
            <span :class="['tag', row.ingredient]">{{ INGREDIENT_INFO[row.ingredient].name }}</span>
            <strong v-if="row.text">{{ row.text }}</strong>
            <span v-else class="muted">Left out</span>
            <span class="muted small">{{ row.by }}{{ row.own ? ', own words' : '' }}</span>
          </li>
        </ul>
      </section>

      <section v-else-if="game.phase === 'running'" class="panel stack">
        <h3>Running it</h3>
        <h1>Tinsel is doing the job with exactly what you gave it.</h1>
        <p class="muted">Nothing more and nothing less. Hold on to something.</p>
      </section>

      <section v-else-if="game.phase === 'result' && ran" class="panel stack">
        <h3>Tinsel ran it</h3>
        <template v-if="state.run">
          <h3>What Tinsel did with it</h3>
          <pre class="output">{{ state.run.text }}</pre>
        </template>
        <p v-else class="muted small">Tinsel's line was busy, so here is what the build says on its own.</p>
        <h1>A bridge of {{ planks.length }} planks. The weakest is {{ MATERIAL_NAMES[material(game)].toLowerCase() }}.</h1>
        <ul class="lessons">
          <li v-for="plank in planks" :key="plank.ingredient">
            <span :class="['chip', plank.material]">{{ plank.material }}</span>
            <span :class="['tag', plank.ingredient]">{{ INGREDIENT_INFO[plank.ingredient].name }}</span>
          </li>
        </ul>
        <h3>What went into it</h3>
        <ul class="ticks">
          <li v-for="(line, index) in ran.lines" :key="index">
            <span :class="line.kind === 'good' || line.kind === 'bonus' ? 'done' : 'error'">{{ MARK[line.kind] }}</span>
            <span :class="['tag', line.ingredient]">{{ INGREDIENT_INFO[line.ingredient].name }}</span>
            <span>
              <strong v-if="line.piece">{{ line.piece }}. </strong>{{ line.text }}
            </span>
          </li>
        </ul>
        <p v-if="!Object.keys(state.pieces).length" class="muted">Nobody made anything, so nothing got built.</p>
        <p class="lesson"><strong>{{ build.name }}:</strong> {{ build.lesson }}</p>
      </section>

      <section v-else-if="(game.phase === 'crossing' || game.phase === 'card') && result" class="panel stack">
        <template v-if="game.phase === 'crossing'">
          <h3>The crossing</h3>
          <ol class="babies">
            <li v-for="(character, index) in line" :key="index" :class="{ waiting: index >= revealed }">
              <span class="dot" :class="index < revealed ? (result.across[index] ? 'done' : 'error') : 'muted'">
                {{ index < revealed ? (result.across[index] ? '✓' : '✗') : '·' }}
              </span>
              <strong>{{ character.name }}</strong>
              <span class="muted">{{ character.fact }}</span>
            </li>
          </ol>
        </template>
        <template v-if="revealed >= CROSSERS">
          <h1>{{ result.won ? 'You did it.' : 'Not this time.' }} {{ result.saved }} of {{ CROSSERS }} across.</h1>
          <p>
            <strong>{{ result.score }} points:</strong> {{ result.saved }} across at 10 each, plus {{ result.bonus }} for nice
            touches, minus {{ result.hintCost }} for hints. You needed {{ WIN_AT }} across to win.
          </p>
          <p v-if="result.saved < CROSSERS && result.weakestPlank">
            The weakest plank was <strong>{{ INGREDIENT_INFO[result.weakestPlank].name }}</strong>. A bridge is only as strong
            as that one.
          </p>
        </template>
        <div v-if="game.phase === 'card'" class="stack">
          <h3>What you take back to your desk</h3>
          <p class="lesson"><strong>"{{ build.claim }}"</strong> {{ build.lesson }}</p>
          <p class="muted">Next time somebody says one of the others at work, the matrix below says what it is made of.</p>
        </div>
      </section>

      <section v-if="['result', 'crossing', 'card'].includes(game.phase)" class="panel stack">
        <h3>The recipe matrix. {{ build.name }} is lit up</h3>
        <Matrix :pick="game.build" />
      </section>

      <p v-if="state.hint && ['solo', 'collab'].includes(game.phase)" class="panel hint">
        <strong>The recipe (cost {{ HINT_COST }} points):</strong> this needs
        <span v-for="key in needed" :key="key" :class="['tag', key]">{{ INGREDIENT_INFO[key].name }}</span>
      </p>

      <footer v-if="hostKey" class="row controls">
        <button v-if="game.phase === 'lobby'" class="go" :disabled="!game.players.length || !game.picked" @click="host('start')">
          {{ !game.picked ? 'Pick what to build first' : !game.players.length ? 'Waiting for players' : 'Start the game' }}
        </button>
        <button v-if="nextLabel" class="go" @click="host('next')">{{ nextLabel }}</button>
        <button v-if="['solo', 'collab'].includes(game.phase) && !state.hint" @click="host('hint')">
          Show the recipe (costs {{ HINT_COST }} points)
        </button>
      </footer>
      <p v-else class="muted small">This screen is watching. The screen that started the game has the buttons.</p>
    </template>
  </main>
</template>

<style scoped>
.picks {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
  gap: 10px;
}
.pick {
  display: grid;
  gap: 4px;
  justify-items: start;
  text-align: left;
  padding: 12px 14px;
  background: var(--panel);
  border: 2px solid var(--edge);
  border-radius: 12px;
  font-weight: 400;
  color: var(--sub);
}
.pick strong {
  color: var(--text);
  font-size: 1.05rem;
}
.pick.on {
  border-color: var(--action);
  background: var(--tile);
}
.pick.draw {
  border-style: dashed;
}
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
.played li.out {
  opacity: 0.6;
}
.output {
  margin: 0;
  padding: 14px 16px;
  white-space: pre-wrap;
  font: inherit;
  font-size: 1.15rem;
  color: var(--text);
  background: var(--tile);
  border-left: 4px solid var(--action);
  border-radius: 8px;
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
