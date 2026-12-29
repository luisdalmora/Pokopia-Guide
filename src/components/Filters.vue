<script setup>
defineProps(["compact"]);
import { Search } from "lucide-vue-next";

import { inject } from "vue";
const {
  labels,
  ready,
  page,
  q,
  filters,
  status,
  complete,
  batch,
  options,
  left,
  base,
  results,
  friends,
} = inject("guide");
</script>
<template>
  <div class="panel filters">
    <div class="bar">
      <input
        type="search"
        placeholder="Search by name or number"
        v-model="q"
      /><select v-for="o in options.slice(0, 2).filter(v=>!compact || v.k!=='cat')" v-model="filters[o.k]">
        <option :value="undefined">{{ o.name }}</option>
        <option v-for="v in o.values">{{ v }}</option>
      </select>
      <label
        v-if="['Cooking', 'Crafting', 'Habitat Dex', 'Housing'].includes(page)"
        ><input type="checkbox" v-model="filters.ready" /> In stock</label
      ><label v-if="page === 'Habitat Dex'"
        ><input type="checkbox" v-model="filters.left" /> Missing Pokémon</label
      >
      <label v-if="page==='Habitat Dex'"><input type="checkbox" v-model="filters.builtMissing"/> Built · missing Pokémon</label>
      <button
        @click="
          filters = {};
          q = '';
          status = 'All';
        "
      >
        Clear
      </button>
    </div>
    <details>
      <summary>More filters</summary>
      <div class="bar">
        <select v-for="o in options.slice(2)" v-model="filters[o.k]">
          <option :value="undefined">{{ o.name }}</option>
          <option v-for="v in o.values">{{ v }}</option></select
        ><label
          ><input type="checkbox" v-model="filters.favorite" /> Favorites
          only</label
        >
      </div>
    </details>
  </div>
  <small v-if="!compact && page === 'Pokédex'"
    >Counts below include individual forms. Registration is shared by Pokédex
    number.</small
  >
  <div class="bar">
    <button
      v-for="k in ['All', 'Pending', 'Completed']"
      @click="status = k"
      :class="{ active: status === k }"
    >
      {{ k }} ·
      {{
        k === "All"
          ? base.length
          : base.filter((x) => complete(x) === (k === "Completed")).length
      }}</button
    ><button v-if="labels[page] && results.length" @click="batch">
      {{page==="Habitat Dex"?"Discover":"Mark"}} {{ results.length }}…
    </button>
  </div>
</template>
