<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

import { currentGap, lessonById, readyToCross, score, type GameState } from '@day28/game'

import type { Room } from '@/room/room'

import BridgeView from './BridgeView.vue'
import PieceCard from './PieceCard.vue'

const props = defineProps<{ room: Room; state: GameState }>()

/**
 * Who is playing on this laptop right now. With everyone on one laptop, players take turns by
 * picking their name. In real multiplayer each laptop is one player and this goes away.
 */
const me = ref(props.state.players[0]?.id ?? '')

const gap = computed(() => currentGap(props.state)!)
const lesson = computed(() => lessonById(gap.value.lessonId))
const canCross = computed(() => props.state.phase === 'building' && readyToCross(props.state))

const now = ref(Date.now())
let timer = 0
onMounted(() => (timer = window.setInterval(() => (now.value = Date.now()), 1000)))
onBeforeUnmount(() => clearInterval(timer))

const elapsed = computed(() => {
  const seconds = Math.max(0, Math.floor((now.value - (props.state.startedAt ?? now.value)) / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
})
</script>

<template>
  <section class="game">
    <header class="top">
      <div>
        <p class="kicker">Gap {{ state.gapIndex + 1 }} of {{ state.gaps.length }}</p>
        <h2>{{ lesson.number }}. {{ lesson.title }}</h2>
      </div>
      <dl class="stats">
        <div><dt>Time</dt><dd>{{ elapsed }}</dd></div>
        <div><dt>Score</dt><dd>{{ score(state) }}</dd></div>
        <div><dt>Falls</dt><dd>{{ state.falls }}</dd></div>
      </dl>
    </header>

    <BridgeView :state="state" />

    <div class="lesson">
      <p><strong>What went wrong:</strong> {{ lesson.failure }}</p>
      <p class="question">{{ lesson.question }}</p>
    </div>

    <nav class="seats" aria-label="Who's playing">
      <span>Playing as</span>
      <button
        v-for="player in state.players"
        :key="player.id"
        :class="{ quiet: player.id !== me }"
        :style="player.id === me ? { background: player.colour } : { color: player.colour }"
        :aria-pressed="player.id === me"
        @click="me = player.id"
      >
        {{ player.name }}
      </button>
    </nav>

    <div class="pieces">
      <PieceCard v-for="piece in gap.pieces" :key="piece.id" :room="room" :piece="piece" :players="state.players" :me="me" />
    </div>

    <div class="cross">
      <button v-if="state.phase === 'crossing'" disabled>The toddler is crossing…</button>
      <button v-else :disabled="!canCross" @click="room.send({ type: 'cross', at: Date.now() })">Send the toddler</button>
      <p v-if="room.judgedBy.value === 'fake'" class="muted">Judged by the fake judge, not Claude.</p>
    </div>
  </section>
</template>

<style scoped>
.game {
  max-width: 64rem;
  margin: 0 auto;
  padding: 1rem;
  display: grid;
  gap: 1rem;
}
.top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: end;
  gap: 1rem;
}
.kicker {
  color: var(--gold);
  font-weight: 600;
  margin: 0;
}
h2 {
  margin: 0;
}
.stats {
  display: flex;
  gap: 1.25rem;
  margin: 0;
}
.stats dt {
  font-size: 0.75rem;
  color: #9fb0cf;
}
.stats dd {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.lesson {
  background: var(--night-2);
  border-radius: var(--radius);
  padding: 0.9rem 1rem;
}
.lesson p {
  margin: 0;
}
.question {
  margin-top: 0.4rem !important;
  font-size: 1.15rem;
  font-weight: 600;
  color: var(--gold);
}
.seats {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.seats span {
  color: #9fb0cf;
}
.pieces {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
  gap: 0.75rem;
}
.cross {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
}
.cross button {
  background: var(--green);
  font-size: 1.1rem;
  padding: 0.7rem 1.4rem;
}
.muted {
  color: #9fb0cf;
  margin: 0;
}
</style>
