<script setup>
import books from "./data/order.json";
import { ref, computed, watch, nextTick, onMounted } from "vue";
import {
  LayoutDashboard,
  CircleDot,
  Leaf,
  Map,
  Hammer,
  CookingPot,
  Backpack,
  House,
  Trees,
  ScrollText,
  Ellipsis,
  Star,
  Calculator,
  Sun,
  Moon,
  Monitor,
  Search,
  ChevronRight,
  ArrowLeft,
  Plus,
  Check,
  X,
  Cloud,
  BookOpen,
} from "lucide-vue-next";
import Sprite from "./components/Sprite.vue";
import { provide, defineAsyncComponent } from "vue";
import { empty, plan } from "./engine/engine.mjs";
import { useProfile } from "./sync/profile";
import { offline, updated, activate } from "./sync/offline";
import EntryDetail from "./components/EntryDetail.vue";
import GlobalSearch from "./components/GlobalSearch.vue";
const views = {
  Dashboard: defineAsyncComponent(() => import("./views/Dashboard.vue")),
  Pokédex: defineAsyncComponent(() => import("./views/Pokedex.vue")),
  "Habitat Dex": defineAsyncComponent(() => import("./views/Habitats.vue")),
  Maps: defineAsyncComponent(() => import("./views/Maps.vue")),
  Crafting: defineAsyncComponent(() => import("./views/Crafting.vue")),
  Cooking: defineAsyncComponent(() => import("./views/Cooking.vue")),
  Items: defineAsyncComponent(() => import("./views/Items.vue")),
  Housing: defineAsyncComponent(() => import("./views/Housing.vue")),
  "My Paradise": defineAsyncComponent(() => import("./views/MyParadise.vue")),
  Mosslax: defineAsyncComponent(() => import("./views/Mosslax.vue")),
  Calculator: defineAsyncComponent(() => import("./views/CalculatorView.vue")),
  Favorites: defineAsyncComponent(() => import("./views/Favorites.vue")),
  "Field assistant": defineAsyncComponent(
    () => import("./views/Assistant.vue"),
  ),
  "Backup & offline": defineAsyncComponent(() => import("./views/Backup.vue")),
  Sources: defineAsyncComponent(() => import("./views/Sources.vue")),
};
const { db, ensure, pins, areas, read, save } = defineProps([
  "db",
  "ensure",
  "pins",
  "areas",
  "read",
  "save",
]);
const navArt = [
  null,
  "p79-2",
  "h1",
  "i319",
  "i2045",
  "c22",
  "i2340",
  "i99",
  "h2",
  "p108-1",
  null,
];
const menus = [
    "Dashboard",
    "Pokédex",
    "Habitat Dex",
    "Maps",
    "Crafting",
    "Cooking",
    "Items",
    "Housing",
    "My Paradise",
    "Mosslax",
    "More",
  ],
  icons = [
    LayoutDashboard,
    CircleDot,
    Leaf,
    Map,
    Hammer,
    CookingPot,
    Backpack,
    House,
    Trees,
    CookingPot,
    Ellipsis,
  ],
  extra = [
    "Calculator",
    "Favorites",
    "Field assistant",
    "Backup & offline",
    "Sources",
  ];
const colors = [
  "#d35468",
  "#eb6a49",
  "#41a873",
  "#308dc9",
  "#b16a42",
  "#ed953d",
  "#9272d2",
  "#e26491",
  "#409a96",
  "#aa8037",
  "#657887",
];
const labels = {
  Pokédex: ["Seen", "Friend", "Resident"],
  "Habitat Dex": ["Discovered", "Built"],
  Cooking: ["Discovered", "Cooked"],
  Crafting: ["Learned", "Crafted"],
  Items: ["Obtained"],
  Housing: ["Built"],
};
const meals = {
  Soup: "#9f6bd4",
  Smoothie: "#4298d2",
  Salad: "#6ba94e",
  "Hamburger Steak": "#f18a3a",
  Bread: "#e9b929",
};
const all = Object.values(db),
  catalog = all.filter((d) => d.section !== "Options"),
  section = (k) => catalog.filter((d) => d.section === k);
const theme = ref(localStorage.theme || "Auto"),
  world = ref("Main game"),
  s = ref(empty()),
  ready = ref(false),
  note = ref(""),
  page = ref("Dashboard"),
  more = ref(false),
  q = ref(""),
  filters = ref({}),
  status = ref("All"),
  limit = ref(60),
  selected = ref(null),
  focus = ref(""),
  stack = ref([]),
  undo = ref(null),
  task = ref(""),
  daily = ref(false),
  house = ref(""),
  member = ref(""),
  project = ref(""),
  tab = ref("Combined");
const clone = (x) => JSON.parse(JSON.stringify(x));
let timer;
function say(m) {
  note.value = m;
  clearTimeout(timer);
  timer = setTimeout(() => (note.value = ""), 4800);
}
watch(
  theme,
  (t) => {
    document.documentElement.dataset.theme = t;
    localStorage.theme = t;
  },
  { immediate: true },
);

const loadingPage = ref(false),
  lastPage = ref(""),
  recency = ref([]);
let ticket = 0;
async function prepare(sections) {
  const token = ++ticket;
  loadingPage.value = true;
  try {
    await Promise.all(sections.map(ensure));
    return token === ticket;
  } catch {
    say("Unable to load this section. Reconnect or download the offline pack.");
    return false;
  } finally {
    if (token === ticket) loadingPage.value = false;
  }
}
async function go(k) {
  if (!views[k]) return;
  more.value = false;
  if (!(await prepare([k]))) return;
  if (!["Dashboard", "Sources", "Backup & offline"].includes(k)) {
    lastPage.value = k;
    localStorage.setItem(profileKey() + ":last", k);
  }
  page.value = k;
  more.value = false;
  filters.value = {};
  q.value = "";
  if (k !== "Maps") focus.value = "";
  status.value = "All";
  limit.value = 60;
  stack.value = [];
  selected.value = null;
  window.scrollTo(0, 0);
}
async function open(id) {
  if (!db[id] || !(await prepare([db[id].section, "Calculator"]))) return;
  if (selected.value) stack.value.push(selected.value);
  selected.value = id;
  nextTick(() => document.querySelector(".detail")?.scrollTo(0, 0));
}
function close() {
  selected.value = stack.value.pop() || null;
}
function toggle(k) {
  s.value.flags[k] = !s.value.flags[k];
}
const reg = (d) =>
  d.section === "Pokédex"
    ? "registered/" + d.cat + "/" + d.num
    : d.id + "Discovered";
const track = (d) =>
  ["Pokédex", "Habitat Dex"].includes(d.section) ? reg(d) : flag(d);
const registered = (d) => !!s.value.flags[track(d)];
const flag = (d) => d.id + (labels[d.section]?.at(-1) || "Done"),
  done = registered,
  fav = (d) => !!s.value.flags["fav" + d.id],
  d = computed(() => db[selected.value]);
function batch() {
  const a = [...new Set(results.value.map(track))];
  if (
    !confirm(
      "Mark " +
        a.length +
        " filtered entries as " +
        (page.value === "Pokédex"
          ? "registered"
          : page.value === "Habitat Dex"
            ? "discovered"
            : labels[page.value].at(-1).toLowerCase()) +
        "?",
    )
  )
    return;
  undo.value = a.map((k) => [k, !!s.value.flags[k]]);
  for (let k of a) s.value.flags[k] = true;
}
function revert() {
  for (let [k, v] of undo.value) s.value.flags[k] = v;
  undo.value = null;
}
const group = computed(() =>
  page.value === "Favorites"
    ? catalog.filter(fav)
    : page.value === "Calculator"
      ? catalog.filter(
          (d) =>
            d.variants?.length &&
            (tab.value === "Combined" || d.section === tab.value),
        )
      : section(page.value),
);
const fields = {
  cat: "Category",
  types: "Type",
  skills: "Specialty",
  env: "Environment",
  flavor: "Flavor",
  likes: "Preference",
  times: "Time",
  weather: "Weather",
  areas: "Area",
};
const options = computed(() =>
  Object.entries(fields)
    .map(([k, name]) => ({
      k,
      name,
      values: [...new Set(group.value.flatMap((x) => x[k] || []))].sort(),
    }))
    .filter((x) => x.values.length > 1),
);
const left = (d) => d.friends?.filter((k) => !done(db[k])).length || 0;
function shortage(x) {
  return x.variants?.length
    ? Object.values(plan(db, s.value, { [x.id]: 1 }, false).raw).reduce(
        (a, b) => a + b,
        0,
      )
    : Infinity;
}
const bookOrder = new globalThis.Map(books.flat().map((id,i)=>[id,i]));
const base = computed(() => {
  let term = q.value.toLowerCase().trim(),
    f = filters.value;
  let a = group.value.filter(
    (x) =>
      (!term ||
        [
          x.name,
          x.num,
          x.form,
          x.source,
          x.cat,
          ...(x.friends || []).map((i) => db[i].name),
          ...(x.homes || []).map((i) => db[i].name),
          ...(x.skills || []),
        ]
          .join(" ")
          .toLowerCase()
          .includes(term) ||
        x.num === Number(term.replace("#", ""))) &&
      options.value.every(({ k }) => !f[k] || [x[k]].flat().includes(f[k])) &&
      (!f.ready || shortage(x) === 0) &&
      (!f.left || left(x)) &&
      (!f.favorite || fav(x)),
  );
  if (page.value==="Items" || page.value==="Crafting") {
    const rank=x=>bookOrder.get(x.item || x.id) ?? 99999;
    a.sort((x,y)=>rank(x)-rank(y));
  }
  if (f.left) a.sort((x, y) => left(y) - left(x));
  return a;
});
const results = computed(() =>
  base.value.filter(
    (x) => status.value === "All" || done(x) === (status.value === "Completed"),
  ),
);
watch([q, filters, status, tab], () => (limit.value = 60), {
  deep: true,
});
const varOf = (x) => x?.variants?.[s.value.variant[x.id] || 0];
function add(id) {
  s.value.queue[id] = Math.min(999999, (s.value.queue[id] || 0) + 1);
  say(db[id].name + " added to calculator");
}
const quantity = (v) => Math.max(0, Math.min(999999, Math.trunc(+v || 0)));
const calc = computed(() => plan(db, s.value)),
  total = computed(() =>
    Object.values(s.value.queue).reduce((a, b) => a + b, 0),
  );
function saveProject() {
  if (!project.value.trim()) return;
  const { queue, choice, variant, expand } = s.value;
  s.value.projects.push(
    clone({
      id: crypto.randomUUID(),
      name: project.value,
      queue,
      choice,
      variant,
      expand,
    }),
  );
  project.value = "";
}
function restoreProject(x) {
  let { queue, choice, variant, expand } = clone(x);
  Object.assign(s.value, { queue, choice, variant, expand });
}
const links = computed(() =>
  all.filter((x) =>
    x.variants?.some((v) => v.need.some(([k]) => k === selected.value)),
  ),
);
const points = computed(() => pins.filter((t) => t.item === (d.value?.item || selected.value)));
const homes = computed(() =>
  (d.value?.homes || [])
    .map((k) => db[k])
    .sort((a, b) => shortage(a) - shortage(b)),
);
const friends = computed(() =>
  section("Pokédex").filter((x) => s.value.flags[x.id + "Friend"]),
);
const sortedRooms = computed(() =>
  s.value.houses.filter((h) => h.area === s.value.area),
);
function match(h) {
  return friends.value
    .filter((a) => !s.value.houses.some((b) => b.members.includes(a.id)))
    .map((a) => ({
      a,
      n: a.likes.filter((x) => h.members.some((k) => db[k].likes.includes(x)))
        .length,
    }))
    .sort((a, b) => b.n - a.n);
}
function createRoom() {
  if (house.value.trim()) {
    s.value.houses.push({
      id: crypto.randomUUID(),
      name: house.value,
      area: s.value.area,
      members: [],
    });
    house.value = "";
  }
}
const routeAreas = computed(() =>
  areas.map((a) => ({
    a,
    n: [...pins, ...s.value.pins].filter(
      (t) => t.area === a && s.value.flags[t.id],
    ).length,
    max: [...pins, ...s.value.pins].filter((t) => t.area === a).length,
    res: s.value.houses
      .filter((h) => h.area === a)
      .reduce((v, h) => v + h.members.length, 0),
  })),
);
const readyList = computed(() =>
  catalog.filter((x) => x.variants?.length && !done(x) && !shortage(x)),
);
const stats = computed(() =>
  Object.keys(labels).map((k) => {
    const a = [
      ...new globalThis.Map(section(k).map((x) => [track(x), x])).values(),
    ];
    return {
      k,
      n: a.filter(done).length,
      max: a.length,
      icon: icons[menus.indexOf(k)],
      color: colors[menus.indexOf(k)],
    };
  }),
);
const today = () => new Date().toLocaleDateString("en-CA");
function createTask() {
  if (task.value.trim()) {
    s.value.tasks.push({
      id: crypto.randomUUID(),
      name: task.value,
      daily: daily.value,
      area: s.value.area,
    });
    task.value = "";
  }
}

const {
  exportData,
  restoreChecks,
  restore,
  importData,
  profileKey,
} = useProfile({
  s,
  ready,
  world,
  read,
  save,
  db,
  areas,
  go,
  undo,
  note,
  page,
  reg,
  track,
  catalog,
  say,
  clone,
});
const initialized = ref(false);
watch(ready, (v) => {
  if (v) {
    initialized.value = true;
    const k = localStorage.getItem(profileKey() + ":last");
    lastPage.value = views[k] ? k : "";
    recency.value = (localStorage.getItem(profileKey() + ":stars") || "")
      .split(",")
      .filter(Boolean);
  }
});
watch(
  () =>
    Object.keys(s.value.flags).filter(
      (k) => k.startsWith("fav") && s.value.flags[k],
    ),
  (now, old = []) => {
    if (!ready.value) return;
    const ids = now
      .filter((k) => !old.includes(k))
      .reverse()
      .map((k) => k.slice(3));
    recency.value = [...new Set([...ids, ...recency.value])].filter(
      (id) => s.value.flags["fav" + id],
    );
    localStorage.setItem(profileKey() + ":stars", recency.value.join(","));
  },
);
const recent = computed(() =>
  [...new Set([...recency.value, ...catalog.filter(fav).map((x) => x.id)])]
    .map((id) => db[id])
    .filter((x) => x && fav(x))
    .slice(0, 4),
);
const pendingTasks = computed(() =>
  s.value.tasks.filter((t) => !s.value.flags[t.id + (t.daily ? today() : "")]),
);
const progressPct = computed(() =>
  Math.round(
    (100 * stats.value.reduce((n, a) => n + a.n, 0)) /
      stats.value.reduce((n, a) => n + a.max, 0),
  ),
);
provide("guide", {
  db,
  pins,
  areas,
  read,
  save,
  navArt,
  menus,
  icons,
  extra,
  colors,
  labels,
  meals,
  section,
  catalog,
  theme,
  world,
  s,
  ready,
  note,
  offline,
  page,
  more,
  q,
  filters,
  status,
  limit,
  selected,
  focus,
  stack,
  undo,
  task,
  daily,
  house,
  member,
  project,
  tab,
  say,
  go,
  open,
  close,
  toggle,
  reg,
  track,
  done,
  fav,
  d,
  batch,
  revert,
  group,
  options,
  left,
  shortage,
  base,
  results,
  varOf,
  add,
  quantity,
  calc,
  total,
  saveProject,
  restoreProject,
  links,
  points,
  homes,
  friends,
  sortedRooms,
  match,
  createRoom,
  routeAreas,
  readyList,
  stats,
  today,
  createTask,
  exportData,
  restoreChecks,
  restore,
  importData,
  profileKey,
  lastPage,
  recent,
  pendingTasks,
  loadingPage,
  progressPct,
});
</script>
<template>
  <header :class="{ mapping: page === 'Maps' }">
    <div class="wrap line top">
      <button class="brand" @click="go('Dashboard')">
        <img src="/icon.svg" />Pokopia Guide
      </button>
      <GlobalSearch />
      <div class="bar">
        <button
          @click="theme = { Auto: 'Dark', Dark: 'Light', Light: 'Auto' }[theme]"
          :title="theme + ' theme'"
          aria-label="Change theme"
        >
          <component
            :is="theme === 'Auto' ? Monitor : theme === 'Dark' ? Moon : Sun"
          /></button
        ><button
          class="primary"
          @click="go('Calculator')"
          aria-label="Calculator"
        >
          <Calculator /> {{ total }}
        </button>
      </div>
    </div>
    <nav class="wrap desktop">
      <button
        v-for="(k, i) in menus"
        :class="{
          active: page === k || (k === 'More' && extra.includes(page)),
        }"
        @click="k === 'More' ? (more = !more) : go(k)"
      >
        <Sprite v-if="navArt[i]" :d="db[navArt[i]]" :size="34" /><component
          v-else
          :is="icons[i]"
          :style="{ color: colors[i] }"
        />{{ k }}
      </button>
    </nav>
    <nav class="bottomNav">
      <button
        v-for="[dest, title, icon] in [
          ['Dashboard', 'Home', LayoutDashboard],
          ['Pokédex', 'Pokédex', CircleDot],
          ['Maps', 'Maps', Map],
          ['Crafting', 'Crafting', Hammer],
          ['More', 'More', Ellipsis],
        ]"
        :class="{ active: page === dest }"
        @click="dest === 'More' ? (more = !more) : go(dest)"
      >
        <component :is="icon" />{{ title }}
      </button>
    </nav>
    <div class="wrap bar submenu" v-if="more">
      <button
        v-for="k in [menus[2], ...menus.slice(5, 10), ...extra]"
        @click="go(k)"
      >
        {{ k }}
      </button>
    </div>
  </header>
  <div v-if="updated" class="update" role="status">
    A new version is available <button @click="activate">Update now</button>
  </div>
  <main class="wrap" :class="{ mapMain: page === 'Maps' }">
    <div v-if="loadingPage" class="loading" role="status">Loading…</div>
    <div v-if="(!labels[page] && !['Dashboard', 'Maps'].includes(page)) || undo" class="line">
      <h1>{{ page }}</h1>
      <button v-if="undo" @click="revert">Undo batch</button>
    </div>
    <div v-if="!initialized && page === 'Dashboard'" role="status" class="loading">Loading progress…</div>
    <component v-else :is="views[page]" :key="page" />
    <footer v-if="page !== 'Maps'">
      Pokopia Guide · Version 1.0.0 ·
      <button @click="go('Sources')">Data & credits</button
      ><button @click="go('Backup & offline')">{{ offline }}</button>
    </footer>
  </main>
  <EntryDetail />
  <div v-if="note" role="status" class="notice">{{ note }}</div>
</template>
