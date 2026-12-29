<script setup>
import { House, X } from "lucide-vue-next";
import Sprite from "../components/Sprite.vue";
import { inject } from "vue";
const {
  db,
  areas,
  section,
  s,
  selected,
  house,
  go,
  open,
  d,
  points,
  friends,
  sortedRooms,
  match,
  createRoom,
  routeAreas,
  stats,
} = inject("guide");
</script>
<template>
  <div class="stats">
    <button
      v-for="r in routeAreas"
      class="panel stat"
      :class="{ active: s.area === r.a }"
      @click="s.area = r.a"
    >
      <strong>{{ r.a }}</strong>
      <p>{{ r.n }} / {{ r.max }} points · {{ r.res }} residents</p>
    </button>
  </div>
  <br />
  <div class="bar">
    <select v-model="s.area">
      <option v-for="a in areas">{{ a }}</option></select
    ><input
      placeholder="House name"
      v-model="house"
      @keyup.enter="createRoom"
    /><button class="primary" @click="createRoom">Add house</button
    ><button @click="go('Maps')">View map</button>
  </div>
  <p>
    Mark friends in the Pokédex to assign residents. Suggestions rank shared
    preferences.
  </p>
  <div class="stats">
    <section class="panel" v-for="h in sortedRooms">
      <div class="line">
        <h3>{{ h.name }}</h3>
        <button @click="s.houses.splice(s.houses.indexOf(h), 1)">
          Remove house
        </button>
      </div>
      <div class="line" v-for="k in h.members">
        <button @click="open(k)"><Sprite :d="db[k]" />{{ db[k].name }}</button
        ><button @click="h.members.splice(h.members.indexOf(k), 1)">
          <X />
        </button>
      </div>
      <select
        @change="
          h.members.push($event.target.value);
          $event.target.value = '';
        "
      >
        <option value="" disabled selected>Assign friend</option>
        <option v-for="{ a, n } in match(h)" :value="a.id">
          {{ a.name }} {{ a.form }} · {{ n }} shared
        </option>
      </select>
    </section>
  </div>
</template>
