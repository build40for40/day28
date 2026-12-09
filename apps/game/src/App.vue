<script setup lang="ts">
import { ref } from 'vue'

import Phone from './Phone.vue'
import Screen from './Screen.vue'
import { isRoomCode } from './game/api'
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
    error.value = 'A room code is four letters. It is on the main screen.'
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
    <h1>Get the babies across the bridge</h1>
    <p>
      A game for four colleagues and one big screen. Together you write the instructions for an AI sales agent, one plank
      at a time. Every baby is a customer. A lazy plank is made of straw, and babies are heavy.
    </p>
    <p class="muted small">About 20 minutes. Bring a phone each. No babies are harmed.</p>

    <form class="panel stack" @submit.prevent="join">
      <h2>On your phone</h2>
      <label class="stack" for="room-code">
        <span>The four letters on the main screen</span>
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

    <section class="panel stack">
      <h2>On the big screen</h2>
      <p>Open this page on the laptop or TV everyone can see. It gets the bridge, the timer and the buttons.</p>
      <button :disabled="busy" @click="host">Put the game on this screen</button>
    </section>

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
a {
  color: var(--action);
}
</style>
