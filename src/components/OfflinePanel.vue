<script setup lang="ts">
import {
  offline,
  working,
  download,
  complete,
  packSize,
} from "../sync/offline";
</script>
<template>
  <section class="offline">
    <h3>Offline guide</h3>
    <p aria-live="polite">{{ offline }}</p>
    <button
      v-if="!complete"
      class="primary"
      :disabled="working || !packSize"
      @click="download"
    >
      {{ working ? "Downloading…" : "Download data & images · " + packSize }}
    </button>
  </section>
</template>
