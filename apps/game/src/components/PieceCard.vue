<script setup lang="ts">
import { computed } from 'vue'

import { HINT_COST, lessonById, type Piece, type Player } from '@day28/game'

import type { Room } from '@/room/room'

const props = defineProps<{ room: Room; piece: Piece; players: Player[]; me: string }>()

const task = computed(() => lessonById(props.piece.lessonId).pieces.find((candidate) => candidate.id === props.piece.taskId)!)
const owner = computed(() => props.players.find((player) => player.id === props.piece.claimedBy))
const mine = computed(() => props.piece.claimedBy === props.me)
const editable = computed(() => mine.value && props.piece.status === 'claimed')

const ids = computed(() => ({ playerId: props.me, pieceId: props.piece.id }))

function draft(event: Event) {
  props.room.send({ type: 'draft', ...ids.value, answer: (event.target as HTMLTextAreaElement).value })
}
</script>

<template>
  <article class="piece" :class="[piece.status, piece.material]" :style="{ '--colour': owner?.colour ?? 'var(--line)' }">
    <header>
      <h3>{{ task.title }}</h3>
      <span v-if="owner" class="owner">{{ owner.name }}</span>
    </header>

    <template v-if="piece.status === 'open'">
      <button @click="room.send({ type: 'claim', ...ids })">I'll build this</button>
    </template>

    <template v-else-if="editable">
      <p v-if="piece.feedback" class="feedback">{{ piece.feedback }}</p>
      <label class="sr-only" :for="`answer-${piece.id}`">Your answer</label>
      <textarea :id="`answer-${piece.id}`" :value="piece.answer" placeholder="Write your piece of the agent…" @input="draft" />
      <p v-if="piece.hintsUsed > 0" class="hint">💡 {{ task.hint }}</p>
      <div class="actions">
        <button :disabled="!piece.answer.trim()" @click="room.send({ type: 'submit', ...ids })">Build it</button>
        <button v-if="piece.hintsUsed === 0" class="quiet" @click="room.send({ type: 'hint', ...ids })">
          Hint (−{{ HINT_COST }})
        </button>
        <button class="quiet" @click="room.send({ type: 'release', ...ids })">Let go</button>
      </div>
    </template>

    <template v-else-if="piece.status === 'claimed'">
      <p class="muted">{{ owner?.name }} is on it…</p>
    </template>

    <template v-else-if="piece.status === 'judging'">
      <p class="muted">The judge is testing it…</p>
    </template>

    <template v-else>
      <p class="material">{{ piece.material }}</p>
      <p class="feedback">{{ piece.feedback }}</p>
    </template>
  </article>
</template>

<style scoped>
.piece {
  background: var(--snow);
  color: var(--ink);
  border-radius: var(--radius);
  padding: 0.9rem;
  border-top: 6px solid var(--colour);
  display: grid;
  gap: 0.5rem;
  align-content: start;
}
header {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  align-items: baseline;
}
h3 {
  font-size: 1rem;
  margin: 0;
}
.owner {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--muted);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.piece .quiet {
  color: var(--ink);
}
.muted,
.hint {
  color: var(--muted);
  margin: 0;
}
.feedback {
  margin: 0;
}
.material {
  margin: 0;
  font-weight: 700;
  text-transform: capitalize;
}
.straw .material {
  color: #8a6d00;
}
.wood .material {
  color: var(--wood);
}
.metal .material {
  color: #4b5767;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
