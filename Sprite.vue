<script setup>
defineProps({ d: Object, size: { default: 54 } });
</script>
<template>
  <span
    v-if="d?.icon"
    class="sprite"
    :style="{
      backgroundImage: 'url(/' + d.img + '.webp)',
      backgroundPosition:
        '-' + (d.icon % 20) + 'em -' + Math.floor(d.icon / 20) + 'em',
      fontSize: size + 'px',
    }"
  ></span
  ><span v-else class="unknown">◇</span>
</template>
