<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { BUILDS, CROSSERS, INGREDIENTS, INGREDIENT_INFO, MATERIAL_NAMES, MISSION, OWN_LIMIT } from './game/content'
import type { Ingredient } from './game/content'
import { bridge, crossing, current, material, mine } from './game/engine'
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
const making = computed(() => (game.value ? mine(game.value, playerId) : []))
const needed = computed(() => (build.value ? INGREDIENTS.filter((key) => build.value!.recipe[key] === 'need') : []))
const planks = computed(() => (game.value ? bridge(game.value) : []))
const cardsFor = (ingredient: Ingredient) => build.value?.cards.filter((card) => card.ingredient === ingredient) ?? []

const name = ref(storage.get('day28-name') ?? '')
async function join() {
  storage.set('day28-name', name.value)
  await send('join', { playerId, name: name.value })
}

/** The lines this phone is typing, and which ingredients have the "write my own" box open. Reset every game. */
const own = ref<Partial<Record<Ingredient, string>>>({})
const writing = ref<Partial<Record<Ingredient, boolean>>>({})
watch(
  () => `${game.value?.build}-${game.value?.picked}`,
  () => {
    own.value = {}
    writing.value = {}
  },
)

const timers = new Map<string, ReturnType<typeof setTimeout>>()
/** Drops a line that was typed but not sent yet, so it cannot land on top of a later choice. */
const stopTyping = (ingredient: Ingredient) => {
  clearTimeout(timers.get(ingredient))
  timers.delete(ingredient)
}
const pick = (ingredient: Ingredient, card: string) => {
  writing.value[ingredient] = false
  stopTyping(ingredient)
  void send('piece', { playerId, ingredient, card })
}
const leaveOut = (ingredient: Ingredient) => {
  writing.value[ingredient] = false
  stopTyping(ingredient)
  void send('piece', { playerId, ingredient })
}
/** Waits for a pause in the typing before sending, so the main screen keeps up without a request per key. */
function type(ingredient: Ingredient, text: string) {
  own.value[ingredient] = text
  clearTimeout(timers.get(ingredient))
  timers.set(
    ingredient,
    setTimeout(() => {
      timers.delete(ingredient)
      void send('piece', { playerId, ingredient, own: text })
    }, 400),
  )
}

const amDone = computed(() => !!state.value?.ready?.includes(playerId))
const stillMaking = computed(() => (game.value?.players ?? []).filter((player) => !state.value?.ready?.includes(player.id)).length)
/** Sends anything still being typed, then says this player is done with the solo. */
async function done() {
  for (const [ingredient, timer] of timers) {
    clearTimeout(timer)
    await send('piece', { playerId, ingredient, own: own.value[ingredient as Ingredient] ?? '' })
  }
  timers.clear()
  await send('ready', { playerId })
}
function startWriting(ingredient: Ingredient) {
  writing.value[ingredient] = true
  if (own.value[ingredient]?.trim()) type(ingredient, own.value[ingredient]!)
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

    <template v-if="game && me && build && state">
      <section v-if="game.phase === 'lobby'" class="panel stack">
        <h1>You're in, {{ me.name }}.</h1>
        <p v-if="game.picked">
          You're building <strong>{{ build.name.toLowerCase() }}</strong>{{ game.drawn ? ', straight out of the draw' : '' }}.
        </p>
        <p>Look up at the main screen. The game starts when everyone has joined.</p>
      </section>

      <template v-else>
        <section class="panel stack">
          <h3>The mission</h3>
          <p class="small">{{ MISSION }}</p>
        </section>

        <section v-if="game.phase === 'mission'" class="panel stack">
          <h2>Look up.</h2>
          <p>The main screen has the mission, the six ingredients and how a round works.</p>
        </section>

        <section v-else-if="game.phase === 'learn'" class="panel stack">
          <h3>Today you're building</h3>
          <h2 class="quote">{{ build.claim }}</h2>
          <p>{{ build.means }}</p>
          <p class="muted">Look up and talk. Your ingredients are coming.</p>
        </section>

        <template v-else-if="game.phase === 'solo' || game.phase === 'collab'">
          <section class="panel stack">
            <h3>"{{ build.claim }}"</h3>
            <p><strong>Tonight's job:</strong> {{ build.job }}</p>
            <p v-if="game.phase === 'solo'" class="small">
              <strong>Solo.</strong> Make your ingredients below. Nobody can see them yet.
            </p>
            <p v-else class="small">
              <strong>Together.</strong> Everything is on the big screen now. Talk, and change yours if the team agrees.
            </p>
            <p v-if="state.hint" class="small">
              <strong>The recipe:</strong>
              <span v-for="key in needed" :key="key" :class="['tag', key]">{{ INGREDIENT_INFO[key].name }}</span>
            </p>
          </section>

          <section v-for="ingredient in making" :key="ingredient" class="panel stack">
            <div>
              <span :class="['tag', ingredient]">{{ INGREDIENT_INFO[ingredient].name }}</span>
            </div>
            <p class="small">{{ INGREDIENT_INFO[ingredient].plain }} Does "{{ build.name }}" need it? If so, which one?</p>
            <button
              v-for="card in cardsFor(ingredient)"
              :key="card.id"
              :class="['option', { on: state.pieces[ingredient]?.card === card.id }]"
              :aria-pressed="state.pieces[ingredient]?.card === card.id"
              @click="pick(ingredient, card.id)"
            >
              {{ card.text }}
            </button>
            <button
              :class="['option', { on: writing[ingredient] || !!state.pieces[ingredient]?.own }]"
              :aria-pressed="writing[ingredient] || !!state.pieces[ingredient]?.own"
              @click="startWriting(ingredient)"
            >
              Write my own
            </button>
            <label v-if="writing[ingredient] || state.pieces[ingredient]?.own" class="stack" :for="`own-${ingredient}`">
              <span class="small">One line, in your own words</span>
              <input
                :id="`own-${ingredient}`"
                :value="own[ingredient] ?? state.pieces[ingredient]?.own ?? ''"
                :maxlength="OWN_LIMIT"
                autocomplete="off"
                @input="type(ingredient, ($event.target as HTMLInputElement).value)"
              />
            </label>
            <button
              :class="['option', 'out', { on: !state.pieces[ingredient] && !writing[ingredient] }]"
              :aria-pressed="!state.pieces[ingredient] && !writing[ingredient]"
              @click="leaveOut(ingredient)"
            >
              Leave it out
            </button>
          </section>
          <p v-if="!making.length" class="muted">No ingredients for you this round. Help the others decide.</p>
          <template v-if="game.phase === 'solo'">
            <button v-if="!amDone" class="go" @click="done">I'm done</button>
            <p v-else class="panel small" role="status">
              <strong>Done.</strong>
              {{ stillMaking ? `Waiting for ${stillMaking} more.` : 'Here we go.' }} Change anything above and you are back in.
            </p>
          </template>
        </template>

        <section v-else-if="game.phase === 'running'" class="panel stack">
          <h2>Tinsel is running it.</h2>
          <p>Look up.</p>
        </section>

        <section v-else-if="game.phase === 'result'" class="panel stack">
          <h2>{{ planks.length }} planks. The weakest is {{ MATERIAL_NAMES[material(game)].toLowerCase() }}.</h2>
          <div class="row">
            <span v-for="plank in planks" :key="plank.ingredient" :class="['chip', plank.material]">
              {{ INGREDIENT_INFO[plank.ingredient].name }}
            </span>
          </div>
          <p><strong>{{ build.name }}:</strong> {{ build.lesson }}</p>
          <p class="muted">What Tinsel did with it is on the main screen.</p>
        </section>

        <section v-else-if="result" class="panel stack">
          <h2>{{ game.phase === 'crossing' ? 'They are crossing.' : "That's the game." }}</h2>
          <p v-if="game.phase === 'card'">
            {{ result.saved }} of {{ CROSSERS }} across, {{ result.score }} points. The recipe matrix is on the main screen.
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
.option {
  width: 100%;
  text-align: left;
  padding: 12px 14px;
  background: var(--panel);
  border: 2px solid var(--edge);
  border-radius: 10px;
  font-weight: 600;
}
.option.out {
  font-weight: 400;
  color: var(--sub);
  border-style: dashed;
}
.option.on {
  border-color: var(--action);
  border-style: solid;
  background: var(--tile);
}
.tag + .tag {
  margin-left: 6px;
}
</style>
