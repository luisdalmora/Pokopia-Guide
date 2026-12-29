<script setup>
import { Calculator } from "lucide-vue-next";

import { inject } from "vue";
const { page, tab } = inject("guide");
import Collection from "../components/Collection.vue";
</script>
<template>
  <Collection>
    <div class="bar" v-if="page === 'Calculator'">
      <button
        v-for="k in [
          'Combined',
          'Crafting',
          'Habitat Dex',
          'Cooking',
          'Housing',
        ]"
        :class="{ active: tab === k }"
        @click="tab = k"
      >
        {{ k }}
      </button>
    </div>
  </Collection>
</template>
