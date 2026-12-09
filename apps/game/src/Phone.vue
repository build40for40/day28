<script setup lang="ts">
import { computed, ref } from 'vue'

import { BUILDS, HINT_COST, INGREDIENTS, INGREDIENT_INFO, MATERIAL_NAMES, MISSION } from './game/content'
import { crossing, current, hand, material, outcome, slots } from './game/engine'
import { countdown, storage, useRoom } from './room'

const props = defineProps<{ code: string }>()
const { view, error, now, send } = useRoom(props.code)

const playerId = storage.get('day28-player') ?? crypto.randomUUID()
storage.set('day28-player', playerId)

const game = computed(() => view.value?.game ?? null)
const me = computed(() => game.value?.players.find((player) => player.id === playerId) ?? null)
const build = computed(() => (game.value ? BUILDS[game.value.build]! : null))
const state = computed(() => (game.value ? current(game.value) : null))
const timer = computed(() => (game.value ? countdown(game.value.phaseEndsAt, now.value) : ''))
const cards = computed(() => (game.value ? hand(game.value, playerId) : []))
const room = computed(() => (game.value ? slots(game.value.build) : 0))
const needed = computed(() => (build.value ? INGREDIENTS.filter((key) => build.value!.recipe[key] === 'need') : []))
const ran = computed(() => (game.value && state.value ? outcome(game.value.build, state.value.played) : null))

const name = ref(storage.get('day28-name') ?? '')
async function join() {
  storage.set('day28-name', name.value)
  await send('join', { playerId, name: name.value })
}

const play = (cardId: string) => send('play', { playerId, cardId })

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

    <template v-if="game && me && build && state">
      <section v-if="game.phase === 'lobby'" class="panel stack">
        <h1>You're in, {{ me.name }}.</h1>
        <p>Look up at the main screen. The game starts when everyone has joined.</p>
      </section>

      <template v-else>
        <section class="panel stack">
          <h3>The mission</h3>
          <p class="small">{{ MISSION }}</p>
        </section>

        <section v-if="game.phase === 'mission'" class="panel stack">
          <h2>Look up.</h2>
          <p>The main screen has the mission, the six ingredients and how a round works. Nothing to type, ever.</p>
        </section>

        <section v-else-if="game.phase === 'learn'" class="panel stack">
          <h3>Round {{ game.build + 1 }} of {{ BUILDS.length }}</h3>
          <h2 class="quote">{{ build.claim }}</h2>
          <p>{{ build.means }}</p>
          <p class="muted">Look up and talk. Your cards are coming.</p>
        </section>

        <template v-else-if="game.phase === 'build'">
          <section class="panel stack">
            <h3>Round {{ game.build + 1 }}: "{{ build.claim }}"</h3>
            <p><strong>Tonight's job:</strong> {{ build.job }}</p>
            <p class="small muted">{{ state.played.length }} of {{ room }} slots on the plank are full.</p>
            <p v-if="state.hint" class="small">
              <strong>The recipe:</strong>
              <span v-for="key in needed" :key="key" :class="['tag', key]">{{ INGREDIENT_INFO[key].name }}</span>
            </p>
          </section>
          <section class="stack">
            <h3>Your secret cards. Tap to play, tap again to take back</h3>
            <button
              v-for="card in cards"
              :key="card.id"
              :class="['card', { on: state.played.includes(card.id) }]"
              :aria-pressed="state.played.includes(card.id)"
              @click="play(card.id)"
            >
              <span :class="['tag', card.ingredient]">{{ INGREDIENT_INFO[card.ingredient].name }}</span>
              <strong>{{ card.text }}</strong>
              <span class="small">{{ state.played.includes(card.id) ? 'On the plank. Tap to take back' : 'In your hand' }}</span>
            </button>
            <p v-if="!cards.length" class="muted">No cards for you this round. Help the others decide.</p>
            <p class="muted small">
              Some cards are traps, and some ingredients this thing can't use at all. Say yours out loud before you play it.
            </p>
          </section>
        </template>

        <section v-else-if="game.phase === 'result' && ran" class="panel stack">
          <h2>
            {{ MATERIAL_NAMES[material(game, game.build)] }}.
            <span :class="['chip', material(game, game.build)]">{{ ran.grade }} of 3</span>
          </h2>
          <p><strong>{{ build.name }}:</strong> {{ build.lesson }}</p>
          <p class="muted">What each card did is on the main screen.</p>
        </section>

        <section v-else-if="result" class="panel stack">
          <h2>{{ game.phase === 'crossing' ? 'The babies are crossing.' : "That's the game." }}</h2>
          <p v-if="game.phase === 'card'">
            {{ result.saved }} of 10 across, {{ result.score }} points. The finished matrix is on the main screen.
          </p>
          <p v-else>Look up.</p>
          <p v-if="game.phase === 'card'" class="muted small">Costs to see a recipe: {{ HINT_COST }} points each.</p>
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
.card {
  display: grid;
  gap: 6px;
  justify-items: start;
  text-align: left;
  width: 100%;
  padding: 14px;
  background: var(--panel);
  border: 2px solid var(--edge);
  border-radius: 12px;
  font-weight: 400;
  color: var(--sub);
}
.card strong {
  font-size: 1.05rem;
}
.card.on {
  border-color: var(--action);
  background: var(--tile);
}
.card.on .small {
  color: var(--action);
  font-weight: 700;
}
.tag + .tag {
  margin-left: 6px;
}
</style>
