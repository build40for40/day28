<script setup lang="ts">
import { computed } from 'vue'

import Bridge from './Bridge.vue'
import { BABIES, HINT_COSTS, MATERIAL_NAMES, PLANK_LIMIT, PLANKS, ROLES, ROLE_NAMES, STORY, WIN_AT } from './game/content'
import { crossing, current, grade, material, penHolder, ticks } from './game/engine'
import { countdown, storage, useRoom } from './room'

const props = defineProps<{ code: string }>()
const { view, error, now, send } = useRoom(props.code)
const hostKey = storage.get(`day28-host-${props.code}`)

const game = computed(() => view.value?.game ?? null)
const plank = computed(() => (game.value ? PLANKS[game.value.plank]! : null))
const state = computed(() => (game.value ? current(game.value) : null))
const timer = computed(() => (game.value ? countdown(game.value.phaseEndsAt, now.value) : ''))
const joinAt = `${location.host}${import.meta.env.BASE_URL}`.replace(/\/$/, '')

const host = (action: 'start' | 'next' | 'hint') => send('host', { hostKey, do: action })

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
    case 'watch':
      return 'Ask the question'
    case 'question':
      return 'Start the solo'
    case 'solo':
      return 'Start the collab'
    case 'collab':
      return 'Send it to the judge'
    case 'result':
      return game.value.plank < PLANKS.length - 1 ? 'Next plank' : 'Send the babies across'
    case 'crossing':
      return 'Show the Agent Card'
    default:
      return ''
  }
})
const canHint = computed(
  () => !!state.value && ['solo', 'collab'].includes(game.value!.phase) && state.value.hints < HINT_COSTS.length,
)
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

    <template v-if="game && plank && state">
      <Bridge :game="game" :saved="game.phase === 'crossing' || game.phase === 'card' ? savedSoFar : null" />

      <section v-if="game.phase === 'lobby'" class="panel stack">
        <h1>Get the babies across the bridge</h1>
        <p class="quote">{{ STORY }}</p>
        <h3>On the team ({{ game.players.length }} of 4)</h3>
        <p v-if="!game.players.length" class="muted">Nobody yet. Open the link above on your phone.</p>
        <div class="row">
          <span v-for="player in game.players" :key="player.id" class="chip">{{ player.name }}</span>
        </div>
        <p class="muted small">Fewer than four? The roles get shared out, so one brave soul can play all four.</p>
      </section>

      <section v-else-if="game.phase === 'watch'" class="panel stack">
        <h3>Plank {{ game.plank + 1 }}: {{ plank.name }}. Watch it fail</h3>
        <div class="chat stack">
          <p v-for="(line, index) in plank.failure" :key="index" :class="['bubble', line.who]">
            <span class="who">{{ line.who === 'agent' ? 'Our agent' : 'The lead' }}</span>
            {{ line.text }}
          </p>
        </div>
        <p><strong>{{ plank.failureCaption }}</strong> The baby is fine. It bounced.</p>
      </section>

      <section v-else-if="game.phase === 'question'" class="panel stack">
        <h3>Plank {{ game.plank + 1 }}: {{ plank.name }}. Say it out loud</h3>
        <h1 class="quote">{{ plank.question }}</h1>
        <p class="muted">Nobody types yet. Argue about it.</p>
      </section>

      <section v-else-if="game.phase === 'solo'" class="panel stack">
        <h3>Plank {{ game.plank + 1 }}: {{ plank.name }}. Solo</h3>
        <h2>{{ plank.builds }}</h2>
        <p class="muted">Everyone writes their own piece on their phone. Your cards are for your eyes only.</p>
        <ul class="pieces">
          <li v-for="role in ROLES" :key="role">
            <strong>{{ ROLE_NAMES[role] }}</strong>
            <span>{{ plank.tasks[role] }}</span>
            <span :class="state.pieces[role]?.trim() ? 'done' : 'muted'">
              {{ state.pieces[role]?.trim() ? 'written' : 'thinking' }}
            </span>
          </li>
        </ul>
      </section>

      <section v-else-if="game.phase === 'collab'" class="panel stack">
        <h3>Plank {{ game.plank + 1 }}: {{ plank.name }}. Collab</h3>
        <p>
          <strong>{{ penHolder(game)?.name ?? 'Somebody' }} holds the pen.</strong>
          The plank only fits {{ PLANK_LIMIT }} characters, so cut, merge and agree.
        </p>
        <pre class="plank-text draft">{{ state.final || 'Nothing on the plank yet.' }}</pre>
        <p :class="['small', state.final.length > PLANK_LIMIT ? 'error' : 'muted']">
          {{ state.final.length }} of {{ PLANK_LIMIT }} characters
        </p>
      </section>

      <section v-else-if="game.phase === 'judging'" class="panel stack">
        <h3>Plank {{ game.plank + 1 }}: {{ plank.name }}. The test</h3>
        <h1>The judge is counting ticks.</h1>
        <p class="muted">Specific, grounded, checkable. Hold on to something.</p>
      </section>

      <section v-else-if="game.phase === 'result' && state.verdict" class="panel stack">
        <h3>Plank {{ game.plank + 1 }}: {{ plank.name }}. The verdict</h3>
        <h1>
          {{ MATERIAL_NAMES[material(state)] }}.
          <span :class="['chip', material(state)]">{{ grade(state) }} of 3</span>
        </h1>
        <ul class="ticks">
          <li v-for="key in ['specific', 'grounded', 'checkable'] as const" :key="key">
            <span :class="state.verdict[key].pass ? 'done' : 'error'">{{ state.verdict[key].pass ? '✓' : '✗' }}</span>
            <strong>{{ key }}</strong>
            <span>{{ state.verdict[key].reason }}</span>
          </li>
        </ul>
        <p v-if="ticks(state.verdict) > grade(state)" class="muted small">
          You took the answer as a hint, so this plank can be wood at best.
        </p>
        <p v-if="state.verdict.by === 'rules'" class="muted small">
          Judged by the rule book, because the AI judge was out.
        </p>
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
            <strong>{{ result.score }} points:</strong> {{ result.saved }} babies at 10 each, minus {{ result.hintCost }} for
            hints. You needed {{ WIN_AT }} across to win.
          </p>
          <p v-if="result.saved < BABIES.length">
            The weakest plank was <strong>{{ result.weakestPlank + 1 }}, {{ PLANKS[result.weakestPlank]!.name }}</strong>. A
            bridge is only as strong as that one.
          </p>
        </template>
        <div v-if="game.phase === 'card'" class="stack card">
          <h3>Your Agent Card</h3>
          <p class="muted">Swap Pram &amp; Circumstance for your own company and this is a first draft of your sales agent.</p>
          <article v-for="(item, index) in PLANKS" :key="item.name" class="stack">
            <h2>
              {{ index + 1 }} {{ item.name }}
              <span :class="['chip', material(game.planks[index]!)]">{{ material(game.planks[index]!) }}</span>
            </h2>
            <pre class="plank-text">{{ game.planks[index]!.final || 'Nothing was written.' }}</pre>
          </article>
        </div>
      </section>

      <ul v-if="state.hints && ['solo', 'collab'].includes(game.phase)" class="hints stack">
        <li v-for="n in state.hints" :key="n" class="panel">
          <h3>Hint {{ n }} (cost {{ HINT_COSTS[n - 1] }} points)</h3>
          <p>{{ plank.hints[n - 1] }}</p>
        </li>
      </ul>

      <footer v-if="hostKey" class="row controls">
        <button v-if="game.phase === 'lobby'" class="go" :disabled="!game.players.length" @click="host('start')">
          Start the game
        </button>
        <button v-if="nextLabel" class="go" @click="host('next')">{{ nextLabel }}</button>
        <button v-if="canHint" @click="host('hint')">Buy a hint (costs {{ HINT_COSTS[state.hints] }} points)</button>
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
.chat {
  gap: 8px;
}
.bubble {
  max-width: 46ch;
  padding: 10px 14px;
  border-radius: 12px;
  background: var(--tile);
  color: var(--text);
}
.bubble.buyer {
  align-self: flex-end;
  border: 1px solid var(--edge);
  background: transparent;
}
.who {
  display: block;
  font-size: 0.72rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}
.pieces,
.ticks,
.babies,
.hints {
  list-style: none;
  padding: 0;
  margin: 0;
}
.pieces li,
.ticks li,
.babies li {
  display: grid;
  gap: 4px 12px;
  padding: 8px 0;
  border-top: 1px solid var(--line);
}
.pieces li {
  grid-template-columns: minmax(0, 9rem) minmax(0, 1fr) auto;
}
.ticks li,
.babies li {
  grid-template-columns: 1.5rem minmax(0, 7rem) minmax(0, 1fr);
}
.babies li.waiting {
  opacity: 0.45;
}
.done {
  color: var(--good);
  font-weight: 700;
}
.draft {
  background: var(--tile);
  border-radius: 8px;
  padding: 12px;
  min-height: 6rem;
}
.card article {
  border-top: 1px solid var(--line);
  padding-top: 12px;
}
.controls {
  position: sticky;
  bottom: 0;
  background: var(--bg);
  padding: 12px 0;
  border-top: 1px solid var(--line);
}
@media (max-width: 560px) {
  .pieces li,
  .ticks li,
  .babies li {
    grid-template-columns: 1.5rem minmax(0, 1fr);
  }
  .pieces li {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
