<script setup lang="ts">
import { ref } from 'vue'

import Phone from './Phone.vue'
import Screen from './Screen.vue'
import { isRoomCode } from './game/api'
import { CROSSERS, MISSION, STORY, WIN_AT } from './game/content'
import { createRoom, storage } from './room'

const query = new URLSearchParams(location.search)
const screenCode = (query.get('screen') ?? '').toUpperCase()
const roomCode = (query.get('room') ?? '').toUpperCase()

const typed = ref('')
const error = ref('')
const busy = ref(false)

async function host() {
  busy.value = true
  error.value = ''
  try {
    const room = await createRoom()
    storage.set(`day28-host-${room.code}`, room.hostKey)
    location.search = `?screen=${room.code}`
  } catch (problem) {
    error.value = problem instanceof Error ? problem.message : 'Something went wrong.'
    busy.value = false
  }
}

function join() {
  const code = typed.value.trim().toUpperCase()
  if (!isRoomCode(code)) {
    error.value = 'A room code is four letters. It is on the big screen.'
    return
  }
  location.search = `?room=${code}`
}
</script>

<template>
  <Screen v-if="isRoomCode(screenCode)" :code="screenCode" />
  <Phone v-else-if="isRoomCode(roomCode)" :code="roomCode" />
  <main v-else class="home stack">
    <div class="logo"><span class="a">40</span><span class="b">(</span><span class="c">40</span><span class="b">)</span></div>
    <h1>Get the characters across the bridge</h1>

    <section class="stack">
      <h3>Mission</h3>
      <p class="big">{{ MISSION }}</p>
      <p>{{ STORY }} Every character is waiting to IPO at the New York Stock Exchange. Get {{ WIN_AT }} of the {{ CROSSERS }} across the bridge and you win.</p>
    </section>

    <section class="stack">
      <h3>Instructions</h3>
      <ol class="steps">
        <li>Put the game on the big screen everyone can see. It shows four letters.</li>
        <li>Everyone joins on their own phone with those four letters.</li>
        <li>Pick something people say at work, like "I built an agent", or draw one at random.</li>
        <li>Your phone holds your own ingredients. Pick a card, write a line of your own or leave it out, then fix the build together.</li>
        <li>Each ingredient it needs becomes a plank, then five AI characters cross. Metal holds all five, wood three, straw one.</li>
      </ol>
      <p class="muted small">Up to four players, about 5 minutes a game. Nobody is harmed, there are rubber rings.</p>
    </section>

    <section class="panel stack">
      <h2>1. On the big screen</h2>
      <p>Open this page on the laptop or TV everyone can see. It gets the bridge, the timer and the buttons.</p>
      <button class="go" :disabled="busy" @click="host">Put the game on this screen</button>
    </section>

    <form class="panel stack" @submit.prevent="join">
      <h2>2. On your phone</h2>
      <label class="stack" for="room-code">
        <span>The four letters on the big screen</span>
        <input
          id="room-code"
          v-model="typed"
          class="code"
          maxlength="4"
          autocapitalize="characters"
          autocomplete="off"
          placeholder="ABCD"
        />
      </label>
      <button class="go" type="submit">Join the team</button>
    </form>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p class="muted small">
      Day 28 of <a href="https://build40for40.com">40 for 40</a>, built live from London.
      <a href="https://github.com/build40for40/day28">Read the code</a>.
    </p>
  </main>
</template>

<style scoped>
.home {
  max-width: 34rem;
  margin: 0 auto;
  padding: 28px 16px 48px;
}
.code {
  font-size: 1.6rem;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  text-align: center;
}
.big {
  font-size: 1.15rem;
  color: var(--text);
  font-weight: 700;
}
.steps {
  margin: 0;
  padding-left: 1.4rem;
  color: var(--text);
}
.steps li + li {
  margin-top: 6px;
}
a {
  color: var(--action);
}
</style>
