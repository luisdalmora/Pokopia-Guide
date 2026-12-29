<script setup lang="ts">
import { computed } from "vue";
const p = withDefaults(
  defineProps<{
    d?: { img?: string; icon?: number | null; featured?: boolean };
    size?: number;
  }>(),
  { size: 54 },
);
const tile = computed(() => {
  const d = p.d,
    i = d?.icon;
  if (!d?.img || i == null || !Number.isInteger(i) || i < 0) return null;
  const src = d.featured
    ? "home-" + d.img + "-" + i
    : d.img + "-" + Math.floor(i / 60);
  return {
    fontSize: p.size + "px",
    backgroundImage: "url(/content/" + src + ".webp)",
    backgroundSize: d.featured ? "100%" : "20em auto",
    backgroundPosition: d.featured
      ? "center"
      : -(i % 20) + "em " + -Math.floor((i % 60) / 20) + "em",
  };
});
</script>
<template>
  <span v-if="tile" class="sprite" :style="tile" aria-hidden="true"></span
  ><span v-else class="unknown">◇</span>
</template>
