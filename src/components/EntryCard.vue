<script setup>
import { Star, Plus } from "lucide-vue-next";
import HabitatStatus from "./HabitatStatus.vue";
import Sprite from "../components/Sprite.vue";
import { inject } from "vue";
const {
  db,
  menus,
  colors,
  labels,
  meals,
  section,
  s,
  open,
  toggle,
  track,
  done,complete,
  fav,
  d,
  left,
  varOf,
  add,
  quantity,
  friends,
} = inject("guide");
defineProps(["x"]);
</script>
<template>
  <article
    class="panel card"
    :class="{ finished: complete(x) }"
    :key="x.id"
    :style="{
      '--accent': meals[x.cat] || colors[menus.indexOf(x.section)],
    }"
  >
    <div class="line">
      <small>{{
        x.table
          ? "Stage " + x.slot
          : x.num
            ? "#" + String(x.num).padStart(3, "0")
            : x.cat
      }}</small
      ><button aria-label="Favorite" @click="toggle('fav' + x.id)">
        <Star :fill="fav(x) ? '#ffc149' : 'none'" />
      </button>
    </div>
    <button class="face" @click="open(x.id)">
      <Sprite
        v-if="x.icon != null"
        :d="x"
        :size="x.img === 'habitat' ? 100 : 76"
      /><strong>{{ x.name }}</strong
      ><small v-if="x.form">{{ x.form }}</small>
    </button>
    <div class="tags">
      <span
        v-for="tag in [
          x.env,
          x.flavor,
          ...(x.skills || []),

          x.move,
        ].filter(Boolean)"
        >{{ tag }}</span
      >
    </div>
    <div class="bar" v-if="x.tool">
      <button
        v-for="[k, n] in varOf(x).need"
        :title="db[k].name"
        @click="open(k)"
      >
        <Sprite :d="db[k]" :size="30" />×{{ n }}
      </button>
    </div>
    <HabitatStatus v-if="x.friends" :x="x"/>
    <div class="line bottom">
      <label
        ><input type="checkbox" v-model="s.flags[track(x)]" />{{
          x.section === "Pokédex"
            ? "Registered"
            : x.section === "Habitat Dex"
              ? "Discovered"
              : labels[x.section]?.at(-1)
        }}</label
      ><input
        v-if="x.section === 'Items'"
        type="number"
        min="0"
        :value="s.stock[x.id] || 0"
        @change="s.stock[x.id] = quantity($event.target.value)"
        aria-label="In stock"
      /><button
        aria-label="Add to calculator"
        class="add"
        v-if="x.variants?.length"
        @click="add(x.id)"
      >
        <Plus />
      </button>
    </div>
  </article>
</template>
