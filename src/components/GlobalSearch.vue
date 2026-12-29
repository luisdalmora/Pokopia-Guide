<script setup>
import { ref, inject, computed } from "vue";
import { Search, X } from "lucide-vue-next";
import Sprite from "./Sprite.vue";
const { catalog, open } = inject("guide");
const term = ref("");
const clean = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const index = catalog.map((x) => [clean(x.name + " " + (x.form || "")), x]);
const matches = computed(() => {
  const q = clean(term.value.trim());
  const result = {};
  if (q)
    for (const [key, x] of index)
      if (key.includes(q) || String(x.num) === q.replace(/^#/, "")) {
        const group = (result[x.section] ??= []);
        if (group.length < 5) group.push(x);
      }
  return result;
});
function show(x) {
  term.value = "";
  open(x.id);
}
</script>
<template>
  <div class="global" @keydown.esc="term = ''">
    <Search /><input
      type="search"
      v-model="term"
      aria-label="Search guide"
      placeholder="Search Pokémon, items, recipes…"
      @keydown.enter="
        Object.values(matches)[0]?.[0] && show(Object.values(matches)[0][0])
      "
    />
    <div v-if="term.trim()" class="suggest panel">
      <button class="dismiss" aria-label="Clear search" @click="term = ''">
        <X />
      </button>
      <p v-if="!Object.keys(matches).length">No matches</p>
      <section v-for="(rows, k) in matches">
        <h3>{{ k }}</h3>
        <button v-for="x in rows" :key="x.id" @click="show(x)">
          <Sprite :d="x" :size="32" />{{ x.name }} {{ x.form }}
        </button>
      </section>
    </div>
  </div>
</template>
