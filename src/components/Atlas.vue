<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from "vue";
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
import fieldData from "../data/field.json";
import {projectField} from "../data/fieldMap.mjs";
import FieldSlice from "./FieldSlice.vue";
import zones from "../data/zones.json";
import Sprite from "./Sprite.vue";
const p = defineProps([
  "db",
  "save",
  "read",
  "pins",
  "s",
  "areas",
  "toggle",
  "open",
  "focus",
]);
const showList = ref(innerWidth>1060),
  showFilters = ref(false);
const mapKey = computed(() => floor.value==="Relief" ? "relief:" + region.value : "terrain:" + layer.value);
const personal = ref(""),
  terrainStatus = ref("");
let rev = 0;
async function loadTerrain() {
  const run = ++rev;
  personal.value = "";
  terrainStatus.value = "";
  const src = await p.read(mapKey.value);
  if (run === rev) personal.value = src || "";
}
async function setTerrain(e) {
  const key = mapKey.value;
  try {
    let data = "";
    if (e) {
      const f = e.target.files[0];
      if (!f) return;
      e.target.value = "";
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
        f.size > 8000000
      )
        throw Error();
      data = await new Promise((ok, no) => {
        const reader = new FileReader();
        reader.onload = () => ok(reader.result);
        reader.onerror = no;
        reader.readAsDataURL(f);
      });
      const img = new Image();
      img.src = data;
      await img.decode();
    }
    await p.save(key, data);
    await loadTerrain();
  } catch {
    terrainStatus.value = "Choose a JPG, PNG or WebP under 8 MB.";
  }
}
function locate(t) {
  sel.value = t;
  if(innerWidth<=1060)showList.value=false;
  zoom(Math.max(field.value?4:2.5,scale.value));
  const v = box.value.querySelector(".view");
  dx.value = (0.5 - t.left / 100) * v.clientWidth * scale.value;
  dy.value = (0.5 - t.top / 100) * v.clientHeight * scale.value;
}
const referenceUrl = "/reference.webp";
const localMap = import.meta.env.VITE_LOCAL_REFERENCE === "yes";
const box = ref(),
  scale = ref(1),
  dx = ref(0),
  dy = ref(0),
  q = ref(p.pins.find(t=>t.id===p.focus)?.name || p.focus || ""),
  cat = ref(""),
  pending = ref(false),
  placing = ref(false),
  sel = ref(),
  label = ref(""),
  kind = ref("Resource");
const region = computed(() => p.areas.indexOf(p.s.area));
const zone=computed(()=>zones[region.value]);
const floor = ref("Field map");
const field=computed(()=>floor.value==="Field map");
const bounds=computed(()=>fieldData.bounds[region.value]);
const cutaway=ref(false), sliceError=ref(false);
watch(sel,()=>{cutaway.value=false;sliceError.value=false});
const sliceY=computed(()=>field.value && cutaway.value && sel.value && !sel.value.own ? sel.value.y : null);
const ratio=computed(()=>field.value ? bounds.value.w/bounds.value.h : layer.value>=10 ? zone.value.w/zone.value.h : [481/477,533/548,469/533,686/689,1,1,1,471/532,1][layer.value] || 1);
const layer = computed(() =>
  field.value ? 20+region.value : ["Relief", "Game zones"].includes(floor.value) ? 10+region.value : floor.value === "Coordinates"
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
        "Field map", "Surface",
        ...([2, 5].includes(region.value) ? ["Underground"] : []),
        "Relief", "Game zones", "Coordinates",
      ],
);
function autoFloor() {
  floor.value=zone.value ? "Field map" : "Coordinates";
}
autoFloor();
watch(mapKey, loadTerrain, { immediate: true });
watch(floor, () => {
  reset();
  sel.value = null;
  placing.value = false;
  nextTick(frameFinds);
});
let pts = new Map(),
  dist = 0;
function full() {
  const el = box.value.closest(".mapPage");
  if (document.fullscreenElement) document.exitFullscreen();
  else if (el.requestFullscreen)
    el.requestFullscreen().catch(() => el.classList.toggle("edge"));
  else el.classList.toggle("edge");
}
function frameFinds(){
 if((!field.value && floor.value!=="Game zones") || !width.value || !height.value || placing.value || sel.value)return;
 const visible=points.value;
 if(!visible.length)return;
 const bounds=k=>[Math.min(...visible.map(t=>t[k])),Math.max(...visible.map(t=>t[k]))];
 const [l,r]=bounds("left"),[a,b]=bounds("top");
 const view=box.value;
 const factor=Math.min(2.8,(view.clientWidth-85)/width.value*100/(r-l||1),(view.clientHeight-(field.value?195:150))/height.value*100/(b-a||1));
 if(factor<=1)return;
 zoom(factor);
 dx.value=(.5-(l+r)/200)*width.value*scale.value;
 dy.value=(.5-(a+b)/200)*height.value*scale.value-(field.value?0:16);
 clamp();
}
function reset() {
  dx.value = dy.value = 0;
  scale.value = 1;
}
const width=ref(0),height=ref(0);
function clamp(){
 const bound=(v,l)=>Math.max(-l*scale.value/2, Math.min(l*scale.value/2,v));
 dx.value=bound(dx.value,width.value);dy.value=bound(dy.value,height.value)
}
function zoom(n,e=null) {
  const old=scale.value;
  const rect=e?.currentTarget.getBoundingClientRect();
  const x=e?e.clientX-rect.left-rect.width/2:0,y=e?e.clientY-rect.top-rect.height/2:0;
  scale.value = Math.min(32, Math.max(1, n));
  dx.value=x+(dx.value-x)*scale.value/old;
  dy.value=y+(dy.value-y)*scale.value/old;
  clamp();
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
  } else if (!placing.value && scale.value>1) {
    dx.value += e.clientX - old.clientX;
    dy.value += e.clientY - old.clientY;clamp();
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
  if (e.isPrimary && placing.value && label.value.trim()) {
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
    q.value = "";showList.value=desktop.matches;
    cat.value = "";placing.value=false;
    autoFloor();nextTick(frameFinds);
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
    field.value ? a.map(t=>projectField(t,bounds.value)) : layer.value >= 10 ? a.map(t=>({...t,left:100*((t.x+.5)/16-zone.value.x)/zone.value.w,top:100*((t.z+.5)/16-zone.value.y)/zone.value.h})) : layer.value === -1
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
let observer;
const desktop=matchMedia("(min-width:1061px)");
function adjustList(){showList.value=desktop.matches}
onMounted(async()=>{
 desktop.addEventListener("change",adjustList);
 const v=box.value.querySelector(".view"), header=document.querySelector("header");
 observer=new ResizeObserver(()=>{
  box.value.closest(".mapPage").style.setProperty("--head",header.offsetHeight+"px");
  const first=!width.value;
  dx.value*=v.clientWidth/(width.value||1);dy.value*=v.clientHeight/(height.value||1);
  width.value=v.clientWidth;height.value=v.clientHeight;
  if(first)frameFinds();
 });
 observer.observe(v);observer.observe(header);
 await nextTick();
 const t=points.value.find(x=>x.id===p.focus);
 if(t){width.value=v.clientWidth;height.value=v.clientHeight;locate(t)}
});
onUnmounted(()=>{observer?.disconnect();desktop.removeEventListener("change",adjustList)});
const groups=computed(()=>{
 const a=[];
 for(const t of [...list.value].sort((l,r)=>Number(r.id===sel.value?.id)-Number(l.id===sel.value?.id))){
 const near=a.find(u=>Math.hypot((u.left-t.left)*width.value,(u.top-t.top)*height.value)*scale.value<3800);
 if(near)near.members.push(t);else a.push({...t,members:[t]});
 }
 return a;
});
const nearby=computed(()=>groups.value.find(u=>u.id===sel.value?.id)?.members||[]);
watch(list,l=>{if(sel.value&&!l.some(t=>t.id===sel.value.id))sel.value=null});
function choose(t){
 if(t.members.length>1) zoom(scale.value*2);
 locate(t.members[0]);
}
async function detail(){
 if(document.fullscreenElement)await document.exitFullscreen();
 box.value.closest(".mapPage").classList.remove("edge");
 if(sel.value.item)p.open(sel.value.item)
}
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
  <div class="bar mapFilter" :class="{ expanded: showFilters }">
    <button
      @click="
        showList = !showList;
        showFilters = false;
      "
      :class="{ active: showList }"
    >
      Finds
    </button>
    <select aria-label="Region" v-model="s.area">
      <option v-for="a in areas">{{ a }}</option></select
    ><button
      class="filtertoggle"
      @click="
        showFilters = !showFilters;
        showList = false;
      "
      :aria-expanded="showFilters"
    >
      Filters {{ pending || cat || q ? "•" : "" }}</button
    ><select aria-label="Map layer" v-model="floor">
      <option v-for="f in floors">{{ f }}</option></select
    ><input placeholder="Find a point" v-model="q" /><select v-model="cat">
      <option value="">All categories</option>
      <option v-for="(_, k) in marks">{{ k }}</option></select
    ><label><input type="checkbox" v-model="pending" /> Missing only</label
    ><button
      @click="
        placing = !placing;
        showFilters = false;sel=null;
      "
    >
      {{ placing ? "Cancel" : "+ Custom pin" }}
    </button>
  </div>
  <div v-if="placing" class="bar pinForm">
    <button @click="placing = false">Cancel</button>
    <input placeholder="Pin name" v-model="label" /><select v-model="kind">
      <option v-for="k in ['Resource', 'Pokémon', 'Collectible', 'Custom']">
        {{ k }}
      </option>
    </select>
    Name your pin, then tap the map.
  </div>
  <div class="split atlas" :class="{withList:showList}">
    <div class="board panel" :class="{fieldBoard:field}" :style="{'--ratio':ratio}" ref="box">
      <div class="bar">
        <button aria-label="Zoom in" @click="zoom(scale * 1.4)"><Plus /></button
        ><button aria-label="Zoom out" @click="zoom(scale / 1.4)">
          <Minus /></button
        ><button aria-label="Reset" @click="reset"><LocateFixed /></button
        ><button aria-label="Full screen" @click="full()">
          <Maximize /></button
        >{{ list.length }} {{list.length===1?"point":"points"}}
      </div>
      <div
        class="view"
        @wheel.prevent="zoom(scale * ($event.deltaY < 0 ? 1.2 : 0.83),$event)"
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
              field ? (sliceY!=null ? 'none' : 'url(/field'+region+'.webp)') :
              layer >= 0 && personal
                ? 'url(' + personal + ')'
                : floor==='Relief' ? 'url(/relief'+region+'.webp)'
                : layer>=10 ? 'url(/zone'+region+'.svg)' : layer >= 0
                  ? 'url(/map' + layer + '.svg)'
                  : undefined,
            backgroundSize: layer >= 0 ? '100% 100%' : undefined,
            transform:
              'translate(' + dx + 'px,' + dy + 'px) scale(' + scale + ')',
          }"
        >
          <FieldSlice v-if="sliceY!=null" :area="region" :bounds="bounds" :ceiling="sliceY" @failure="cutaway=false;sliceError=true"/>
          <button
            v-for="t in groups"
            :key="t.id"
            v-show="sliceY==null || t.id===sel?.id"
            class="pin"
            :aria-label="t.members.length>1 ? t.name + ' and ' + (t.members.length-1) + ' nearby' : t.name"
            :title="t.members.map(x=>x.name).join(' · ')"
            :class="[
              t.color,
              { done: t.members.every(m=>s.flags[m.id]), chosen: t.id === sel?.id },
            ]"
            :style="{
              left: t.left + '%',
              top: t.top + '%',
              transform: 'translate(-50%,-50%) scale(' + 1 / scale + ')',
            }"
            @click="choose(t)"
          >
            <b v-if="t.members.length>1" class="cluster" aria-hidden="true">{{t.members.length}}</b>
            <Sprite v-if="t.item" :d="db[t.item]" :size="25" /><component
              v-else
              :is="marks[t.cat]"
            />
          </button>
        </div>
      </div>
      <small class="scaleNote" v-if="field && !placing">
        {{ sliceError ? "Level unavailable · Showing overview" : sliceY!=null ? "Cutaway · Y "+sliceY : "Field map · All levels" }} <span v-if="!sel"> · Numbers group nearby finds</span>
      </small>
      <small class="scaleNote" v-else-if="layer>=10 && !personal">
        <template v-if="floor==='Relief'">Estimated relief · Low <i class="heightKey"></i> High · All floors</template>
        <template v-else>Game zones · estimated 16 blocks per cell</template>
      </small>
      <small v-else-if="!sel && !personal" class="scaleNote">
        {{ layer===-1 ? "Relative positions" : floor + " · approximate locations" }} · Numbers group nearby finds
      </small>
      <div v-if="sel" class="bar selection">
        <button aria-label="Close point" @click="sel=null">×</button>
        <select v-if="nearby.length>1" aria-label="Nearby finds" :value="sel.id" @change="locate(nearby.find(t=>t.id===$event.target.value))"><option v-for="m in nearby" :value="m.id">{{m.name}} · {{m.x}}, {{m.y}}, {{m.z}}</option></select>
        <button v-if="field && !sel.own" @click="cutaway=!cutaway;sliceError=false" :aria-pressed="cutaway">{{cutaway ? "Show overview" : "View level "+sel.y}}</button>
        <button @click="toggle(sel.id)">
          {{ s.flags[sel.id] ? "✓ Found" : "Mark found" }}</button
        ><button @click="detail()">
          {{ sel.name }} {{ sel.count ? "× " + sel.count : "" }}</button
        ><small>{{
          sel.own ? "Personal pin" : "X "+sel.x+" · Y "+sel.y+" · Z "+sel.z
        }}</small
        ><small v-if="field && sel.item==='i1346'">Reward ID 3377 · item name unconfirmed</small><button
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
    <section class="panel" :class="{ closed: !showList }">
      <div class="line">
        <h3>Finds</h3>
        <small
          >{{ list.filter((t) => s.flags[t.id]).length }} /
          {{ list.length }}</small
        >
      </div>
      <details class="maptools" v-if="field">
        <summary>How to read the map</summary>
        <p>Colors show terrain reconstructed from game blocks. Dotted areas have no mapped surface. Each icon is centered on its pickup block. Numbers group nearby finds.</p>
        <p>Choose a find to zoom in. View level hides surfaces above its Y coordinate. Your own buildings and changes may differ.</p>
      </details>
      <details class="maptools" v-else-if="layer >= 0">
        <summary>
          {{ personal ? "Your screenshot" : floor==="Relief"?"Relative height":layer>=10?"Zone boundaries":"Terrain estimate" }} · Map options
        </summary>
        <p>
          Number badges group nearby finds. Select a find to center it and see its coordinates.
          X and Z locate the block. Y is its height. Relief combines every floor on an estimated height grid.
          Game zones shows boundaries. Coordinates includes older pins.<span v-if="region === 1"> Switch to Relief for the two finds missing from Surface.</span>
        </p>
        <p>Use a screenshot cropped to the map edges on this device.</p>
        <label class="import primary"
          >Use game screenshot<input
            hidden
            type="file"
            accept="image/jpeg,image/png,image/webp"
            @change="setTerrain"
        /></label>
        <button v-if="personal" @click="setTerrain(null)">
          Restore diagram</button
        >{{ terrainStatus }}
        <p>
          <a href="https://pokopia.cv/maps">Pokopia.cv</a> ·
          <a href="https://pokopiamap.com/map/bubbly-basin">Pokopia Map</a>
        </p>
      </details>
      <details v-if="localMap && s.area === areas[0]">
        <summary>View supplied reference map</summary>
        <img :src="referenceUrl" style="width: 100%" />
      </details>
      <div class="scroll">
        <p v-if="!list.length">No matching finds.</p><div class="line" v-for="t in list" :key="t.id">
          <input
            type="checkbox"
            :checked="s.flags[t.id]"
            @change="toggle(t.id)"
          /><button @click="locate(t)" :title="t.own?t.name:t.name + ' · X ' + t.x + ' Y ' + t.y + ' Z ' + t.z" :class="{active:sel?.id===t.id}">
            <Sprite v-if="t.item" :d="db[t.item]" :size="34" />{{ t.name
            }}<small v-if="t.count > 1">×{{ t.count }}</small>
          </button>
        </div>
      </div>
    </section>
  </div>
</template>
