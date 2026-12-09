<script setup lang="ts">
import { createLocalRoom } from '@/room/localRoom'

import GameScreen from './components/GameScreen.vue'
import LobbyScreen from './components/LobbyScreen.vue'
import WonScreen from './components/WonScreen.vue'

/** Swap this for a remote room when the game goes properly multiplayer. Nothing below changes. */
const room = createLocalRoom()
const state = room.state
</script>

<template>
  <main>
    <LobbyScreen v-if="state.phase === 'lobby'" :room="room" :state="state" />
    <WonScreen v-else-if="state.phase === 'won'" :room="room" :state="state" />
    <GameScreen v-else :key="state.startedAt ?? 0" :room="room" :state="state" />
  </main>
</template>
