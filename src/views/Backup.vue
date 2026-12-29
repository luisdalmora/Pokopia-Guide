<script setup>


import { inject } from "vue";
const {
  read,
  section,
  world,
  status,
  exportData,
  restoreChecks,
  restore,
  importData,
  profileKey,
} = inject("guide");
import OfflinePanel from "../components/OfflinePanel.vue";
</script>
<template>
  <section class="panel">
    <h2>Local profile · {{ world }}</h2>
    <OfflinePanel />
    <div class="bar">
      <button @click="exportData">Export backup</button
      ><label class="primary import"
        >Import progress<input
          hidden
          type="file"
          accept=".json"
          @change="importData" /></label
      ><button
        @click="read(profileKey() + '-previous').then((v) => v && restore(v))"
      >
        Restore previous import
      </button>
    </div>
    <p>Changes are saved on this device. Export a backup before clearing site data.</p>
    <button @click="restoreChecks">Reapply 1,861 starting checks</button>
  </section>
</template>
