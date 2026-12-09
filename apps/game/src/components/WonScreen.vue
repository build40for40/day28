<script setup lang="ts">
import { computed } from 'vue'

import { score, type GameState } from '@day28/game'

import type { Room } from '@/room/room'

import BridgeView from './BridgeView.vue'

const props = defineProps<{ room: Room; state: GameState }>()

const minutes = computed(() => Math.max(1, Math.round(((props.state.finishedAt ?? 0) - (props.state.startedAt ?? 0)) / 60_000)))
</script>

<template>
  <section class="won">
    <BridgeView :state="state" />
    <h1>The baby made it to Santa 🎄</h1>
    <p>
      {{ score(state) }} points in about {{ minutes }} minute{{ minutes === 1 ? '' : 's' }}, with
      {{ state.falls }} fall{{ state.falls === 1 ? '' : 's' }} along the way.
    </p>
    <button @click="room.send({ type: 'reset' })">Play again</button>
  </section>
</template>

<style scoped>
.won {
  max-width: 48rem;
  margin: 0 auto;
  padding: 1rem;
  display: grid;
  gap: 1rem;
  justify-items: start;
}
</style>
