<script setup>
import { Cloud } from "lucide-vue-next";

import { inject } from "vue";
const {
  read,
  section,
  world,
  status,
  email,
  password,
  syncing,
  exportData,
  restore,
  importData,
  account,
  syncStatus,
  profileKey,
  importGuest,
  connect,
  cloud,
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
    <h2>Optional sync</h2>
    <div v-if="cloud">
      <template v-if="account">
        <p>
          Personal guide · <b role="status">{{ syncStatus }}</b>
        </p>
        <p>
          Your progress syncs automatically when online. Offline edits stay on
          this device until reconnection. Guest progress is separate.
        </p>
        <div class="bar">
          <button class="primary" :disabled="syncing" @click="connect('sync')">
            Sync now</button
          ><button :disabled="syncing" @click="importGuest">
            Import guest progress</button
          ><button :disabled="syncing" @click="connect('signOut')">
            Disconnect this device
          </button>
        </div></template
      >
    </div>
    <p v-else>Changes are saved in this browser. Export a backup before clearing site data or moving to another device.</p>
  </section>
</template>
