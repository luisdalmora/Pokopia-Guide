<script setup>
import { inject } from "vue";
const { meals, page, filters, go } = inject("guide");
import Collection from "../components/Collection.vue";
</script>
<template>
  <Collection>
    <div class="bar" v-if="page === 'Cooking'">
      <button @click="go('Mosslax')">Mosslax guide</button
      ><button
        v-for="(color, k) in meals"
        :style="{ borderBottom: '4px solid ' + color }"
        @click="filters.cat = filters.cat === k ? '' : k"
      >
        {{ k }}
      </button>
    </div>
  </Collection>
</template>
