<script setup lang="ts">
import { BUILDS, INGREDIENTS, INGREDIENT_INFO } from './game/content'

/** The column this game built, which stands out. The other five are there to compare. */
defineProps<{ pick: number }>()

const MARK = { need: '●', helps: '◐', no: '' } as const
</script>

<template>
  <div class="scroll">
    <table>
      <thead>
        <tr>
          <th scope="col">Ingredient</th>
          <th v-for="(build, index) in BUILDS" :key="build.name" scope="col" :class="{ ours: index === pick }">
            {{ build.name }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="key in INGREDIENTS" :key="key">
          <th scope="row">
            <span :class="['tag', key]">{{ INGREDIENT_INFO[key].name }}</span>
          </th>
          <td v-for="(build, index) in BUILDS" :key="build.name" :class="{ ours: index === pick }">
            {{ MARK[build.recipe[key]] }}
          </td>
        </tr>
      </tbody>
    </table>
    <p class="muted small key">● needs it. ◐ it helps. Blank means that thing can't use it.</p>
  </div>
</template>

<style scoped>
.scroll {
  overflow-x: auto;
}
table {
  border-collapse: collapse;
  width: 100%;
  min-width: 34rem;
}
th,
td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--line);
  text-align: center;
  color: var(--text);
}
thead th {
  font-size: 0.78rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
  font-weight: 600;
}
th[scope='row'],
thead th:first-child {
  text-align: left;
}
td {
  font-size: 1.2rem;
}
.ours {
  background: var(--tile);
  color: var(--text);
  font-weight: 700;
}
.key {
  margin-top: 8px;
}
</style>
