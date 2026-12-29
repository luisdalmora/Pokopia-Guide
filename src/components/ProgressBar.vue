<script setup>
import { inject } from "vue";
const {} = inject("guide");
defineProps(["a"]);
</script>
<template>
  <div class="meter">
    <i :style="{ width: (100 * a.n) / a.max + '%' }"></i>
  </div>
</template>
