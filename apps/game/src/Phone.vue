<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { MATERIAL_NAMES, MISSION, PLANK_LIMIT, PLANKS } from './game/content'
import type { Role } from './game/content'
import { crossing, current, grade, material, penHolder } from './game/engine'
import { countdown, storage, useRoom } from './room'

const props = defineProps<{ code: string }>()
const { view, error, now, send } = useRoom(props.code)

const playerId = storage.get('day28-player') ?? crypto.randomUUID()
storage.set('day28-player', playerId)

const game = computed(() => view.value?.game ?? null)
const me = computed(() => game.value?.players.find((player) => player.id === playerId) ?? null)
const plank = computed(() => (game.value ? PLANKS[game.value.plank]! : null))
const state = computed(() => (game.value ? current(game.value) : null))
const timer = computed(() => (game.value ? countdown(game.value.phaseEndsAt, now.value) : ''))
const holdsPen = computed(() => !!game.value && penHolder(game.value)?.id === playerId)

const name = ref(storage.get('day28-name') ?? '')
async function join() {
  storage.set('day28-name', name.value)
  await send('join', { playerId, name: name.value })
}

/** What this phone is typing. The server's copy only replaces it when a new round starts. */
const pieces = ref<Partial<Record<Role, string>>>({})
const final = ref('')
watch(
  () => `${game.value?.plank}:${game.value?.phase}`,
  () => {
    if (game.value?.phase === 'solo') pieces.value = { ...current(game.value).pieces }
    if (game.value?.phase === 'collab') final.value = current(game.value).final
  },
)

const timers = new Map<string, ReturnType<typeof setTimeout>>()
/** Waits for a pause in the typing before sending, so the main screen keeps up without a request per key. */
function later(key: string, run: () => void) {
  clearTimeout(timers.get(key))
  timers.set(key, setTimeout(run, 400))
}
function typePiece(role: Role, text: string) {
  pieces.value[role] = text
  later(role, () => send('piece', { playerId, role, text }))
}
function typeFinal(text: string) {
  final.value = text
  later('final', () => send('final', { playerId, text }))
}
function lock() {
  clearTimeout(timers.get('final'))
  void send('final', { playerId, text: final.value, lock: true })
}

const result = computed(() => (game.value ? crossing(game.value) : null))
</script>

<template>
  <main class="phone stack">
    <header class="row top">
      <div class="logo"><span class="a">40</span><span class="b">(</span><span class="c">40</span><span class="b">)</span></div>
      <span class="muted small">Room {{ code }}</span>
      <span v-if="timer" class="timer">{{ timer }}</span>
    </header>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="!game && !error" class="muted">Finding the room.</p>

    <form v-if="game && !me" class="panel stack" @submit.prevent="join">
      <h1>Who's this?</h1>
      <label class="stack" for="player-name">
        <span>Your name, so the team knows who to shout at</span>
        <input id="player-name" v-model="name" maxlength="20" autocomplete="given-name" required />
      </label>
      <button class="go" type="submit">Join the team</button>
    </form>

    <template v-if="game && me && plank && state">
      <section v-if="game.phase === 'lobby'" class="panel stack">
        <h1>You're in, {{ me.name }}.</h1>
        <p>Look up at the main screen. The game starts when everyone has joined.</p>
      </section>

      <template v-else>
        <section class="panel stack">
          <h3>The mission</h3>
          <p class="small">{{ MISSION }}</p>
        </section>

        <section v-if="game.phase === 'mission' || game.phase === 'practice'" class="panel stack">
          <h2>Look up.</h2>
          <p>
            {{
              game.phase === 'mission'
                ? 'The main screen has the mission and how a round works.'
                : 'Practice round: a lazy answer and a good one. Nothing to type yet.'
            }}
          </p>
        </section>

        <section v-else-if="game.phase === 'watch'" class="panel stack">
          <h2>Look up.</h2>
          <p>Our agent is messing up a chat on the main screen. Plank {{ game.plank + 1 }}: {{ plank.name }}.</p>
          <p class="quote">{{ plank.question }}</p>
        </section>

        <template v-else-if="game.phase === 'solo' || game.phase === 'collab'">
          <section v-for="role in me.roles" :key="role" class="panel stack">
            <h3>Your secret clues{{ me.roles.length > 1 ? `, set ${me.roles.indexOf(role) + 1}` : '' }}</h3>
            <ul class="cards">
              <li v-for="card in plank.cards[role]" :key="card">{{ card }}</li>
            </ul>
            <template v-if="game.phase === 'solo'">
              <label class="stack" :for="`piece-${role}`">
                <strong>Your bit: {{ plank.tasks[role].label }}</strong>
                <span>Finish this sentence. The answer is in your clues.</span>
                <span class="quote starter">{{ plank.tasks[role].starter }}</span>
                <textarea
                  :id="`piece-${role}`"
                  :value="pieces[role] ?? ''"
                  :maxlength="PLANK_LIMIT"
                  :placeholder="plank.tasks[role].starter"
                  @input="typePiece(role, ($event.target as HTMLTextAreaElement).value)"
                ></textarea>
              </label>
              <p class="muted small">A strong answer has a name or a number in it, and a rule you could check.</p>
            </template>
          </section>

          <section v-if="game.phase === 'collab'" class="panel stack">
            <template v-if="holdsPen">
              <label class="stack" for="final-plank">
                <strong>You hold the pen. Make it one plank.</strong>
                <span class="small">Everyone's sentences are in the box under their labels. Fix them together, out loud.</span>
                <textarea
                  id="final-plank"
                  class="tall"
                  :value="final"
                  @input="typeFinal(($event.target as HTMLTextAreaElement).value)"
                ></textarea>
              </label>
              <p :class="['small', final.length > PLANK_LIMIT ? 'error' : 'muted']">
                {{ final.length }} of {{ PLANK_LIMIT }} characters{{
                  final.length > PLANK_LIMIT ? '. Too long for the plank, so cut some.' : ''
                }}
              </p>
              <button class="go" :disabled="!final.trim() || final.length > PLANK_LIMIT" @click="lock">
                Lock it in and call the judge
              </button>
            </template>
            <template v-else>
              <h2>{{ penHolder(game)?.name ?? 'Somebody' }} holds the pen.</h2>
              <p>Tell them what's in your clues. They can't see them, and the judge will check.</p>
            </template>
          </section>
        </template>

        <section v-else-if="game.phase === 'judging'" class="panel stack">
          <h2>The judge is counting ticks.</h2>
          <p>Look up.</p>
        </section>

        <section v-else-if="game.phase === 'result' && state.verdict" class="panel stack">
          <h2>
            {{ MATERIAL_NAMES[material(state)] }}.
            <span :class="['chip', material(state)]">{{ grade(state) }} of 3</span>
          </h2>
          <p>The reasons are on the main screen.</p>
        </section>

        <section v-else-if="result" class="panel stack">
          <h2>{{ game.phase === 'crossing' ? 'The babies are crossing.' : 'That\'s the game.' }}</h2>
          <p v-if="game.phase === 'card'">
            {{ result.saved }} of 10 across, {{ result.score }} points. Your Agent Card is on the main screen.
          </p>
          <p v-else>Look up.</p>
        </section>
      </template>
    </template>
  </main>
</template>

<style scoped>
.phone {
  max-width: 34rem;
  margin: 0 auto;
  padding: 16px 16px 40px;
}
.top {
  justify-content: space-between;
}
.timer {
  font-size: 1.4rem;
  font-weight: 800;
  color: var(--text);
  font-variant-numeric: tabular-nums;
}
.cards {
  margin: 0;
  padding-left: 1.1rem;
  color: var(--text);
}
.cards li + li {
  margin-top: 6px;
}
.starter {
  color: var(--text);
  font-weight: 700;
}
.tall {
  min-height: 14rem;
}
</style>
