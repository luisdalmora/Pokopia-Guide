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
          {{ account.email }} · <b role="status">{{ syncStatus }}</b>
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
            Sign out
          </button>
        </div></template
      >
      <form v-else class="bar" @submit.prevent="connect('signInWithPassword')">
        <input
          type="email"
          autocomplete="email"
          required
          placeholder="Email"
          v-model="email"
        /><input
          type="password"
          autocomplete="current-password"
          required
          placeholder="Password"
          v-model="password"
        />
        <button :disabled="syncing" class="primary">Sign in</button
        ><button type="button" :disabled="syncing" @click="connect('signUp')">
          Create account
        </button>
        <p>
          Sign in on both devices with the same email. Local progress stays
          separate until you import it.
        </p>
      </form>
    </div>
    <p v-else>
      Cloud sync is not configured. Transfer a JSON backup between devices.
    </p>
  </section>
</template>
