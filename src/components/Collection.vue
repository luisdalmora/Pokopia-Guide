<script setup>
import { Calculator, X } from "lucide-vue-next";
import Sprite from "../components/Sprite.vue";
import { inject } from "vue";
const {
  db,
  s,
  page,
  more,
  limit,
  project,
  open,
  d,
  results,
  quantity,
  calc,
  total,
  saveProject,
  restoreProject,
} = inject("guide");
import EntryCard from "./EntryCard.vue";
import Album from "./Album.vue";
import Filters from "./Filters.vue";
</script>
<template>
  <Album v-if="!['Calculator','Favorites'].includes(page)"><slot /></Album>
  <template v-else><slot /><Filters />
  <div :class="{ split: page === 'Calculator' }">
    <div>
      <div
        class="grid"
        :class="{
          dense: ['Items', 'Crafting', 'Calculator'].includes(page),
        }"
      >
        <EntryCard v-for="x in results.slice(0, limit)" :key="x.id" :x="x" />
      </div>
      <button v-if="results.length > limit" class="wide" @click="limit += 60">
        Load more
      </button>
      <p v-if="!results.length">No entries to show.</p>
    </div>
    <aside v-if="page === 'Calculator'" class="panel">
      <h2>My plan · {{ total }}</h2>
      <div class="line" v-for="(n, id) in s.queue">
        <button @click="open(id)">{{ db[id].name }}</button
        ><input
          type="number"
          min="1"
          :value="n"
          @change="s.queue[id] = quantity($event.target.value) || 1"
        /><button @click="delete s.queue[id]"><X /></button>
      </div>
      <label
        ><input type="checkbox" v-model="s.expand" /> Expand intermediate
        recipes</label
      >
      <p v-if="calc.cycles.length">
        Recipe loop detected. Repeated ingredients shown as missing.
      </p>
      <template
        v-for="(name, k) in {
          raw: 'Still needed',
          used: 'From stock',
          made: 'Batches to make',
        }"
        ><h3>{{ name }}</h3>
        <div class="line" v-for="(n, id) in calc[k]">
          <button @click="open(id)">
            <Sprite :d="db[id]" :size="32" />{{ db[id].name }}</button
          >× {{ n }}
        </div></template
      >
      <p>Simulation only. Your stock stays unchanged.</p>
      <div class="bar">
        <input v-model="project" placeholder="Project name" /><button
          @click="saveProject"
        >
          Save</button
        ><button @click="s.queue = {}">Clear plan</button>
      </div>
      <button v-for="x in s.projects" @click="restoreProject(x)">
        Open {{ x.name }}
      </button>
    </aside>
  </div>
  </template>
</template>
