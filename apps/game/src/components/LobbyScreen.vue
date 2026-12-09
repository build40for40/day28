<script setup lang="ts">
import { computed } from 'vue'

import { MAX_PLAYERS, levelById, type GameState } from '@day28/game'

import type { Room } from '@/room/room'
import { SEATS } from '@/players'

const props = defineProps<{ room: Room; state: GameState }>()

const level = computed(() => levelById(props.state.levelId))
const freeSeats = computed(() => SEATS.filter((seat) => !props.state.players.some((player) => player.id === seat.id)))

function addPlayer() {
  const seat = freeSeats.value[0]
  if (seat) props.room.send({ type: 'join', player: seat })
}

function rename(playerId: string, event: Event) {
  props.room.send({ type: 'rename', playerId, name: (event.target as HTMLInputElement).value })
}
</script>

<template>
  <section class="lobby">
    <p class="kicker">Day 28 · a team game</p>
    <h1>Get the baby to Santa</h1>
    <p class="lede">
      A toddler is heading for Santa and the path is full of holes. Your team builds the bridge, one
      piece at a time, by working out how to build an AI sales agent. Lazy answers make straw, and
      straw gives way.
    </p>
    <p class="level">Level: <strong>{{ level.title }}</strong> · {{ level.lessonIds.length }} gaps</p>

    <ul class="players">
      <li v-for="player in state.players" :key="player.id" :style="{ '--colour': player.colour }">
        <span class="dot" aria-hidden="true"></span>
        <label class="sr-only" :for="`name-${player.id}`">Name</label>
        <input :id="`name-${player.id}`" :value="player.name" maxlength="24" @change="rename(player.id, $event)" />
      </li>
    </ul>

    <div class="actions">
      <button class="quiet" :disabled="state.players.length >= MAX_PLAYERS" @click="addPlayer">Add a player</button>
      <button :disabled="state.players.length === 0" @click="room.send({ type: 'start', at: Date.now() })">
        Start the game
      </button>
    </div>
  </section>
</template>

<style scoped>
.lobby {
  max-width: 36rem;
  margin: 0 auto;
  padding: 2rem 1rem;
}
.kicker {
  color: var(--gold);
  font-weight: 600;
  margin: 0 0 0.25rem;
}
h1 {
  font-size: clamp(2rem, 7vw, 3rem);
}
.lede {
  color: #c9d3e6;
}
.players {
  list-style: none;
  padding: 0;
  margin: 1.25rem 0;
  display: grid;
  gap: 0.5rem;
}
.players li {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}
.dot {
  width: 1rem;
  height: 1rem;
  flex: none;
  border-radius: 50%;
  background: var(--colour);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
