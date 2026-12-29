<script setup>
import { ref, computed, watch } from "vue";
import {
  Plus,
  Minus,
  Maximize,
  LocateFixed,
  MapPin,
  Package,
  ScrollText,
  Star,
  Leaf,
  Heart,
} from "lucide-vue-next";
const p = defineProps(["pins", "s", "areas", "toggle", "open", "focus"]);
const referenceUrl = "/reference.webp";
const localMap = import.meta.env.VITE_LOCAL_REFERENCE === "yes";
const box = ref(),
  scale = ref(1),
  dx = ref(0),
  dy = ref(0),
  q = ref(p.focus || ""),
  cat = ref(""),
  pending = ref(false),
  placing = ref(false),
  sel = ref(),
  label = ref(""),
  kind = ref("Resource");
const region = computed(() => p.areas.indexOf(p.s.area));
const floor = ref("Surface");
const layer = computed(() =>
  floor.value === "Coordinates"
    ? -1
    : floor.value === "Underground"
      ? region.value === 2
        ? 7
        : 8
      : region.value,
);
const floors = computed(() =>
  region.value === 6
    ? ["Coordinates"]
    : [
        "Surface",
        ...([2, 5].includes(region.value) ? ["Underground"] : []),
        "Coordinates",
      ],
);
function autoFloor() {
  const pin = p.pins.find(
    (t) =>
      t.area === p.s.area &&
      q.value &&
      t.name.toLowerCase().includes(q.value.toLowerCase()),
  );
  floor.value =
    region.value === 6 || pin?.layer === -1
      ? "Coordinates"
      : pin?.layer >= 7
        ? "Underground"
        : "Surface";
}
autoFloor();
watch(floor, () => {
  reset();
  sel.value = null;
  placing.value = false;
});
let pts = new Map(),
  dist = 0;
function reset() {
  dx.value = dy.value = 0;
  scale.value = 1;
}
function zoom(n) {
  scale.value = Math.min(8, Math.max(1, n));
  if (scale.value === 1) reset();
}
function move(e) {
  if (!pts.has(e.pointerId)) return;
  let old = pts.get(e.pointerId);
  pts.set(e.pointerId, e);
  if (pts.size === 2) {
    let [a, b] = pts.values(),
      r = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    if (dist) zoom((scale.value * r) / dist);
    dist = r;
  } else if (!placing.value) {
    dx.value += e.clientX - old.clientX;
    dy.value += e.clientY - old.clientY;
  }
}
function down(e) {
  if (e.target.closest("button")) return;
  pts.set(e.pointerId, e);
  e.currentTarget.setPointerCapture(e.pointerId);
}
function up(e) {
  if (!pts.has(e.pointerId)) return;
  pts.delete(e.pointerId);
  dist = 0;
  if (placing.value && label.value.trim()) {
    let r = e.currentTarget.querySelector(".plane").getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100,
      y = ((e.clientY - r.top) / r.height) * 100;
    if (x < 0 || x > 100 || y < 0 || y > 100) return;
    const pin = {
      area: p.s.area,
      id: "own" + crypto.randomUUID(),
      name: label.value.trim(),
      cat: kind.value,
      color: "mint",
      left: x,
      top: y,
      own: true,
      layer: layer.value,
    };
    p.s.pins.push(pin);
    sel.value = pin;
    placing.value = false;
    label.value = q.value = cat.value = "";
  }
}
watch(
  () => p.s.area,
  () => {
    reset();
    sel.value = null;
    q.value = "";
    cat.value = "";
    autoFloor();
  },
);
const points = computed(() => {
  const a = p.pins.filter((t) => t.area === p.s.area);
  const norm = (k) => {
    const v = a.map((t) => t[k]),
      min = Math.min(...v),
      max = Math.max(...v);
    return (t) => 7 + (86 * (t[k] - min)) / (max - min || 1);
  };
  const x = norm("x"),
    z = norm("z");
  return (
    layer.value === -1
      ? a.map((t) => ({ ...t, left: x(t), top: z(t) }))
      : a.filter((t) => t.layer === layer.value)
  ).concat(
    p.s.pins.filter(
      (t) => t.area === p.s.area && (t.layer ?? -1) === layer.value,
    ),
  );
});
const list = computed(() =>
  points.value.filter(
    (t) =>
      (!cat.value || t.cat === cat.value) &&
      (!pending.value || !p.s.flags[t.id]) &&
      t.name.toLowerCase().includes(q.value.toLowerCase()),
  ),
);
const marks = {
  Item: Package,
  Recipe: ScrollText,
  "Recipe set": ScrollText,
  Resource: Leaf,
  Pokémon: Heart,
  Collectible: Star,
  Custom: MapPin,
};
</script>
<template>
  <div class="bar">
    <select v-model="s.area">
      <option v-for="a in areas">{{ a }}</option></select
    ><select aria-label="Map layer" v-model="floor">
      <option v-for="f in floors">{{ f }}</option></select
    ><input placeholder="Find a point" v-model="q" /><select v-model="cat">
      <option value="">All categories</option>
      <option v-for="(_, k) in marks">{{ k }}</option></select
    ><label><input type="checkbox" v-model="pending" /> Missing only</label
    ><button @click="placing = !placing">
      {{ placing ? "Cancel" : "+ Custom pin" }}
    </button>
  </div>
  <div v-if="placing" class="bar">
    <input placeholder="Pin name" v-model="label" /><select v-model="kind">
      <option v-for="k in ['Resource', 'Pokémon', 'Collectible', 'Custom']">
        {{ k }}
      </option>
    </select>
    Name your pin, then tap the grid.
  </div>
  <div class="split">
    <div class="board panel" ref="box">
      <div class="bar">
        <button aria-label="Zoom in" @click="zoom(scale * 1.4)"><Plus /></button
        ><button aria-label="Zoom out" @click="zoom(scale / 1.4)">
          <Minus /></button
        ><button aria-label="Reset" @click="reset"><LocateFixed /></button
        ><button
          aria-label="Full screen"
          @click="
            box.ownerDocument.fullscreenElement
              ? box.ownerDocument.exitFullscreen()
              : box.requestFullscreen()
          "
        >
          <Maximize /></button
        >{{ list.length }} points
      </div>
      <div
        class="view"
        @wheel.prevent="zoom(scale * ($event.deltaY < 0 ? 1.2 : 0.83))"
        @pointerdown="down"
        @pointermove="move"
        @pointerup="up"
        @pointercancel="
          pts.clear();
          dist = 0;
        "
      >
        <div
          class="plane"
          :style="{
            backgroundImage:
              layer >= 0 ? 'url(/map' + layer + '.svg)' : undefined,
            backgroundSize: layer >= 0 ? '100% 100%' : undefined,
            transform:
              'translate(' + dx + 'px,' + dy + 'px) scale(' + scale + ')',
          }"
        >
          <button
            v-for="t in list"
            :key="t.id"
            class="pin"
            :title="t.name"
            :class="[
              t.color,
              { done: s.flags[t.id], chosen: t.id === sel?.id },
            ]"
            :style="{
              left: t.left + '%',
              top: t.top + '%',
              transform: 'translate(-50%,-50%) scale(' + 1 / scale + ')',
            }"
            @click="sel = t"
          >
            <component :is="marks[t.cat]" />
          </button>
        </div>
      </div>
      <div v-if="sel" class="bar">
        <button @click="toggle(sel.id)">
          {{ s.flags[sel.id] ? "✓ Found" : "Mark found" }}</button
        ><button @click="sel.item && open(sel.item)">
          {{ sel.name }} {{ sel.count ? "× " + sel.count : "" }}</button
        ><small>{{
          sel.own ? "Personal pin" : [sel.x, sel.y, sel.z].join(", ")
        }}</small
        ><button
          v-if="sel.own"
          @click="
            s.pins = s.pins.filter((t) => t.id !== sel.id);
            sel = null;
          "
        >
          Remove
        </button>
      </div>
    </div>
    <section class="panel">
      <h3>Field coordinates</h3>
      <p>
        <template v-if="layer >= 0"
          >Approximate terrain and positions. Coordinates shows all catalog
          points across floors and your older grid pins.
          <span v-if="region === 1"
            >Two points fall outside the survey.</span
          ></template
        >
        <template v-else
          >Relative X/Z grid. Personal pins stay on the layer where you placed
          them.</template
        >
      </p>
      <p v-if="layer >= 0">
        <a href="https://pokopia.cv/maps" target="_blank" rel="noopener"
          >Pokopia.cv</a
        >
        ·
        <a
          href="https://pokopiamap.com/map/bubbly-basin"
          target="_blank"
          rel="noopener"
          >Pokopia Map</a
        >
      </p>
      <details v-if="localMap && s.area === areas[0]">
        <summary>View supplied reference map</summary>
        <img :src="referenceUrl" style="width: 100%" />
      </details>
      <div class="scroll">
        <div class="line" v-for="t in list">
          <input
            type="checkbox"
            :checked="s.flags[t.id]"
            @change="toggle(t.id)"
          /><button
            @click="
              sel = t;
              reset();
            "
          >
            {{ t.name }}
          </button>
        </div>
      </div>
    </section>
  </div>
</template>
