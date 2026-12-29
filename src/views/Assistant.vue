<script setup>
import Sprite from "../components/Sprite.vue";
import { inject } from "vue";
const { section, q, go, open, d, friends, readyList } = inject("guide");
</script>
<template>
  <section class="panel">
    <h2>Ready with your current stock</h2>
    <p>
      Each option is checked separately. Add several to the calculator to check
      shared stock.
    </p>
    <button v-for="x in readyList" @click="open(x.id)">
      <Sprite :d="x" />{{ x.name }}</button
    ><button v-if="!readyList.length" @click="go('Items')">
      Update inventory
    </button>
    <h2>Find a resource or helper</h2>
    <div class="bar">
      <input v-model="q" placeholder="Item or specialty" /><button
        v-for="x in [...friends, ...section('Items')]
          .filter(
            (x) =>
              q &&
              [x.name, ...(x.skills || [])]
                .join(' ')
                .toLowerCase()
                .includes(q.toLowerCase()),
          )
          .slice(0, 15)"
        @click="open(x.id)"
      >
        {{ x.name }}
      </button>
    </div>
  </section>
</template>
