<script setup>
import { inject } from "vue";
const { db, pins, areas, read, save, s, focus, open, toggle } = inject("guide");
import Atlas from "../components/Atlas.vue";
</script>
<template>
  <div class="mapPage">
    <Atlas
      :s="s"
      :pins="pins"
      :db="db"
      :save="save"
      :read="read"
      :areas="areas"
      :toggle="toggle"
      :open="open"
      :focus="focus" :key="focus"
    />
  </div>
</template>
