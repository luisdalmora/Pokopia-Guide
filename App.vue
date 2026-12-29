<script setup>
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
import Sprite from "./Sprite.vue";
import Atlas from "./Atlas.vue";
import { empty, valid, plan } from "./engine.mjs";
import { cloud, sync } from "./cloud";
const { db, pins, areas, read, save } = defineProps([
  "db",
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
    "Backup & sync",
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
const boosts = [
  [
    "Neutral",
    "#92a2b4",
    [
      "Leppa Berry|Lum Berry|Bruised berry|Curry and rice|Fresh Water",
      "Simple salad|Simple soup|Simple bread|Simple hamburger steak",
      "Vibrant hamburger steak",
    ],
    ["Slightly more friendship", "More friendship", "Much more friendship"],
  ],
  [
    "Sour",
    "#ebbe38",
    [
      "Aspear Berry|Tomato|Soda Pop",
      "Shredded salad|Leppa bread|Tomato hamburger steak",
      "Flavorful soup",
    ],
    [
      "+1 daily shop discount",
      "+2 daily shop discounts",
      "+3 daily shop discounts",
    ],
  ],
  [
    "Dry",
    "#a49af2",
    [
      "Chesto Berry|Wheat|Cave mushrooms|Roserade Tea",
      "Mushroom soup|Mushroom hamburger steak",
      "Crushed-berry salad",
    ],
    [
      "Slightly more Lugia & Ho-Oh spawns",
      "More Lugia & Ho-Oh spawns",
      "Many more Lugia & Ho-Oh spawns",
    ],
  ],
  [
    "Sweet",
    "#f38eb6",
    [
      "Pecha Berry|Bean|Common Candy|Rare Candy|Moomoo Milk coffee",
      "Leppa salad|Potato hamburger steak",
      "Fluffy bread",
    ],
    ["+3 treasures per area", "+6 treasures per area", "+9 treasures per area"],
  ],
  [
    "Bitter",
    "#a1d660",
    [
      "Rawst Berry|Potato|Seaweed",
      "Seaweed salad|Seaweed soup|Recycled bread",
      "Bitter hamburger steak",
    ],
    [
      "+1 ripple per area · Slightly more Stardust",
      "+2 ripples per area · More Stardust",
      "+3 ripples per area · Much more Stardust",
    ],
  ],
  [
    "Spicy",
    "#ffae51",
    [
      "Fresh carrot|Chili Sauce",
      "Electrifying soup|Carrot bread",
      "Crouton salad|Healthy soup|Bread bowl",
    ],
    [
      "Slightly more habitat spawns",
      "More habitat spawns",
      "Many more habitat spawns",
    ],
  ],
];
const food = (name) =>
  section("Cooking").find((x) => x.name === name) ||
  section("Items").find((x) => x.cat === "Food" && x.name === name);
const all = Object.values(db),
  catalog = all.filter((d) => d.section !== "Options"),
  section = (k) => catalog.filter((d) => d.section === k);
const theme = ref(localStorage.theme || "Auto"),
  world = ref("Main game"),
  s = ref(empty()),
  ready = ref(false),
  note = ref(""),
  offline = ref("Checking…"),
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
  tab = ref("Combined"),
  email = ref(""),
  password = ref(""),
  syncing = ref(false);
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
async function load(w) {
  ready.value = false;
  world.value = localStorage.world = w;
  const token = ++loading;
  await pendingSave.catch(() => {});
  let v = await read(profileKey(w));
  if (token !== loading) return;
  if (
    import.meta.env.VITE_LOCAL_REFERENCE === "yes" &&
    !account.value &&
    !(await read("capture-import-v1")) &&
    (!v || valid(v, db))
  ) {
    try {
      const input = await (await fetch("/progress.json")).json();
      const accepted = new Set(catalog.map(track));
      if (
        input.format === "pokopia-checks-1" &&
        input.checks.every((k) => accepted.has(k))
      ) {
        if (v) await save(profileKey(w) + "-previous", v);
        v = v || empty();
        for (const k of input.checks) v.flags[k] = true;
        await save(profileKey(w), v);
        await save("capture-import-v1", true);
      }
    } catch {}
  }
  if (v && !valid(v, db)) {
    note.value = "Invalid profile. Original preserved. Restore a backup.";
    page.value = "Backup & sync";
    return;
  }
  world.value = localStorage.world = w;
  if (v && !areas.includes(v.area)) v.area = areas[0];
  if (v)
    for (const x of catalog) {
      if (
        (x.section === "Pokédex" &&
          (v.flags[x.id + "Friend"] || v.flags[x.id + "Seen"])) ||
        (x.section === "Habitat Dex" && v.flags[x.id + "Built"])
      )
        v.flags[reg(x)] ??= true;
    }
  s.value = v || {
    ...empty(),
    area: areas[0],
  };
  undo.value = null;
  go("Dashboard");
  await nextTick();
  ready.value = true;
}
watch(
  s,
  () => {
    if (!ready.value) return;
    edit++;
    pendingSave = save(profileKey(), { ...s.value, stamp: Date.now() });
    pendingSave
      .then(() => queueSync())
      .catch(() => say("Storage failed. Export a backup now."));
  },
  { deep: true, flush: "post" },
);
onMounted(async () => {
  if (cloud) {
    account.value = (await cloud.auth.getSession()).data.session?.user || null;
    cloud.auth.onAuthStateChange((event, session) => {
      if (event !== "INITIAL_SESSION")
        setTimeout(() => switchAccount(session?.user || null), 0);
    });
    window.addEventListener("online", () => queueSync(100));
    window.addEventListener("focus", () => runSync(false));
    setInterval(() => {
      if (!document.hidden) runSync(false);
    }, 30000);
  }
  await load(world.value);
  if (account.value) queueSync(50);
  if ("serviceWorker" in navigator)
    navigator.serviceWorker.ready.then(async () => {
      const keys = (await caches.keys()).filter((k) =>
        k.startsWith("pokopia-"),
      );
      const c = await caches.open(keys.at(-1));
      offline.value = (await c.keys()).length + " files cached";
    });
});
function go(k) {
  page.value = k;
  more.value = false;
  filters.value = {};
  q.value = focus.value = "";
  status.value = "All";
  limit.value = 60;
  stack.value = [];
  selected.value = null;
  window.scrollTo(0, 0);
}
function open(id) {
  if (!db[id]) return;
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
const points = computed(() => pins.filter((t) => t.item === selected.value));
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
function exportData() {
  const a = document.createElement("a");
  a.download = "Pokopia-" + world.value + ".json";
  a.href = URL.createObjectURL(new Blob([JSON.stringify(s.value)]));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function restore(v) {
  if (!valid(v, db)) throw Error("Backup failed validation");
  edit++;
  const key = profileKey();
  await save(key + "-previous", (await read(key)) || empty());
  ready.value = false;
  if (!areas.includes(v.area)) v.area = areas[0];
  s.value = v;
  await save(key, v);
  await nextTick();
  ready.value = true;
  undo.value = null;
  queueSync();
  say("Profile restored");
}
async function importData(e) {
  try {
    let v = JSON.parse(await e.target.files[0].text());
    if (v.format === "pokopia-checks-1") {
      const allowed = new Set(catalog.map(track));
      if (!Array.isArray(v.checks) || !v.checks.every((k) => allowed.has(k)))
        throw Error();
      const next = clone(s.value);
      let count = 0;
      for (const k of v.checks)
        if (!next.flags[k]) {
          next.flags[k] = true;
          count++;
        }
      if (confirm("Add " + count + " checks and keep all existing progress?")) {
        await restore(next);
        say(count + " checks added");
      }
    } else if (confirm("Replace this profile with the backup?"))
      await restore(v);
  } catch {
    say("Invalid backup. Profile unchanged.");
  }
  e.target.value = "";
}
const account = ref(null),
  syncStatus = ref("Local only");
const profileKey = (w = world.value) =>
  account.value ? "user:" + account.value.id + ":" + w : w;
let pendingSave = Promise.resolve(),
  timeout,
  edit = 0,
  loading = 0,
  paused = false;
function queueSync(delay = 1200) {
  clearTimeout(timeout);
  if (!cloud || !account.value || !ready.value || paused) return;
  syncStatus.value = navigator.onLine
    ? "Changes queued"
    : "Offline · changes saved here";
  timeout = setTimeout(() => runSync(false), delay);
}
async function runSync(manual = false) {
  if (
    !cloud ||
    !account.value ||
    !ready.value ||
    syncing.value ||
    (!manual && paused)
  )
    return;
  if (!navigator.onLine) {
    syncStatus.value = "Offline · waiting for connection";
    return;
  }
  const owner = account.value.id;
  syncing.value = true;
  try {
    await pendingSave;
    for (const w of [world.value]) {
      const key = profileKey(w),
        before = edit;
      const local = (await read(key)) || {
        ...empty(),
        area: areas[0],
      };
      const last = await read(key + ":synced");
      const next = await sync({
        world: w,
        local,
        owner,
        db,
        last,
        ask(keys) {
          if (!manual) return;
          const choice = prompt(
            "Both devices edited " +
              keys.slice(0, 4).join(", ") +
              ". Type local or remote for conflicting fields. Cancel to leave them pending.",
          );
          return choice?.trim().toLowerCase();
        },
      });
      if (owner !== account.value?.id || before !== edit) {
        queueSync();
        return;
      }
      if (JSON.stringify(next) !== JSON.stringify(local)) {
        await save(key + "-previous", local);
        if (before !== edit || owner !== account.value?.id) {
          queueSync();
          return;
        }
        const write = save(key, next);
        if (w === world.value) {
          ready.value = false;
          s.value = clone(next);
          undo.value = null;
          await nextTick();
          ready.value = true;
        }
        await write;
      }
      await save(key + ":synced", next);
    }
    paused = false;
    syncStatus.value = "Synced · " + new Date().toLocaleTimeString();
  } catch (e) {
    paused = /Conflict|validation|Invalid profile/.test(e.message);
    syncStatus.value = e.message;
    if (manual) say(e.message);
  } finally {
    syncing.value = false;
  }
}
async function switchAccount(user) {
  if (user?.id === account.value?.id) return;
  clearTimeout(timeout);
  await pendingSave.catch(() => {});
  account.value = user || null;
  paused = false;
  edit++;
  syncStatus.value = user ? "Connecting…" : "Local only";
  await load(world.value);
  if (user) queueSync(50);
}
async function importGuest() {
  const v = await read(world.value);
  if (!v) return say("No guest progress saved for this world.");
  if (
    confirm(
      "Replace this signed-in world with local guest progress and sync? A backup will be kept.",
    )
  ) {
    const copy = clone(v);
    copy.flags = { ...s.value.flags, ...copy.flags };
    await restore(copy);
    queueSync();
  }
}
async function connect(action) {
  if (action === "sync") return runSync(true);
  try {
    syncing.value = true;
    if (action === "signOut") {
      const { error } = await cloud.auth.signOut({ scope: "local" });
      if (error) throw error;
      await switchAccount(null);
    } else {
      const { data, error } = await cloud.auth[action]({
        email: email.value.trim(),
        password: password.value,
      });
      if (error) throw error;
      if (data.session) await switchAccount(data.session.user);
      else say("Check your email to confirm your account, then sign in.");
    }
    password.value = "";
  } catch (e) {
    say(e.message);
  } finally {
    syncing.value = false;
  }
}
</script>
<template>
  <header>
    <div class="wrap line top">
      <button class="brand" @click="go('Dashboard')">
        <img src="/icon.svg" />Pokopia Guide
      </button>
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
    <nav class="wrap">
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
    <div class="wrap bar submenu" v-if="more">
      <button v-for="k in [...menus.slice(4, 10), ...extra]" @click="go(k)">
        {{ k }}
      </button>
    </div>
  </header>
  <main class="wrap">
    <div v-if="page === 'Dashboard'" class="hero">
      <div>
        <small>MY FIELD GUIDE</small>
        <h1>My Pokopia</h1>
        <p>
          {{ stats[0].n }} registered · {{ stats[1].n }} habitats discovered ·
          {{ total }} in your plan
        </p>
        <button @click="go('Habitat Dex')">
          Explore habitats <ChevronRight />
        </button>
      </div>
      <div class="art">
        <Sprite :d="db['h1']" :size="158" /><Sprite
          :d="db['p1-0']"
          :size="124"
        /><Sprite :d="db['p4-0']" :size="96" />
      </div>
    </div>
    <div v-else class="line">
      <h1>{{ page }}</h1>
      <button v-if="undo" @click="revert">Undo batch</button>
    </div>
    <template v-if="page === 'Dashboard'">
      <h2>Collection progress</h2>
      <div class="stats">
        <button
          class="panel stat"
          v-for="a in stats"
          @click="go(a.k)"
          :style="{ '--accent': a.color }"
        >
          <div class="line">
            <component :is="a.icon" />{{ a.k
            }}<small>{{ a.n }} / {{ a.max }}</small>
          </div>
          <div class="meter">
            <i :style="{ width: (100 * a.n) / a.max + '%' }"></i>
          </div>
        </button>
      </div>
      <div class="twocol">
        <section class="panel">
          <div class="line">
            <h2>Today</h2>
            <small>{{ today() }}</small>
          </div>
          <div class="bar">
            <input
              placeholder="Add a goal"
              v-model="task"
              @keyup.enter="createTask"
            /><label><input type="checkbox" v-model="daily" /> Daily</label
            ><button class="primary" @click="createTask">Add</button>
          </div>
          <label class="line" v-for="t in s.tasks"
            ><input
              type="checkbox"
              v-model="s.flags[t.id + (t.daily ? today() : '')]" />{{ t.name }}
            <small>{{ t.area }} {{ t.daily ? "· Daily" : "" }}</small
            ><button
              @click.prevent="s.tasks.splice(s.tasks.indexOf(t), 1)"
              aria-label="Delete"
            >
              <X /></button
          ></label>
        </section>
        <section class="panel">
          <div class="line">
            <h2>Up next</h2>
            <button @click="go('Field assistant')">See all</button>
          </div>
          <button
            class="line wide"
            v-for="x in (readyList.length
              ? readyList
              : section('Habitat Dex')
                  .filter((x) => !done(x))
                  .sort((a, b) => left(b) - left(a))
            ).slice(0, 3)"
            @click="open(x.id)"
          >
            <Sprite :d="x" :size="44" />{{ x.name
            }}<small>{{
              readyList.length ? "In stock" : left(x) + " unregistered"
            }}</small>
          </button>
        </section>
      </div>
    </template>
    <Atlas
      v-else-if="page === 'Maps'"
      :s="s"
      :pins="pins"
      :db="db"
      :save="save"
      :read="read"
      :areas="areas"
      :toggle="toggle"
      :open="open"
      :focus="focus"
    />
    <template v-else-if="page === 'My Paradise'">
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
            <button @click="open(k)">
              <Sprite :d="db[k]" />{{ db[k].name }}</button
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
      </div></template
    >
    <template v-else-if="page === 'Backup & sync'"
      ><section class="panel">
        <h2>Local profile · {{ world }}</h2>
        <p>
          {{ offline }} · The offline guide includes all three image sheets and
          the terrain diagrams and coordinate grid.
        </p>
        <div class="bar">
          <button @click="exportData">Export backup</button
          ><label class="primary import"
            >Import progress<input
              hidden
              type="file"
              accept=".json"
              @change="importData" /></label
          ><button
            @click="
              read(profileKey() + '-previous').then((v) => v && restore(v))
            "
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
              Your progress syncs automatically when online. Offline edits stay
              on this device until reconnection. Guest progress is separate.
            </p>
            <div class="bar">
              <button
                class="primary"
                :disabled="syncing"
                @click="connect('sync')"
              >
                Sync now</button
              ><button :disabled="syncing" @click="importGuest">
                Import guest progress</button
              ><button :disabled="syncing" @click="connect('signOut')">
                Sign out
              </button>
            </div></template
          >
          <form
            v-else
            class="bar"
            @submit.prevent="connect('signInWithPassword')"
          >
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
            ><button
              type="button"
              :disabled="syncing"
              @click="connect('signUp')"
            >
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
      </section></template
    >
    <section v-else-if="page === 'Sources'" class="panel">
      <h2>About this edition</h2>
      <p>
        Independent fan guide. Collection totals count catalog entries,
        including forms and variants. They do not confirm availability in your
        edition. Blank fields are unverified.
      </p>
      <p>
        Local editions match English item text by name from tables 4906 and
        4915. Catalog, coordinates and sprite sheets adapted from
        <a href="https://github.com/Xzonn/PokemonPokopiaDatabase"
          >Xzonn / PokemonPokopiaDatabase</a
        >
        (GPL v3). Additional locations and guide facts from
        <a href="https://www.serebii.net/pokemonpokopia/">Serebii</a>. Design
        references include Pokopia Companion and PokoTraqr. Mosslax tiers follow
        the supplied chart by Zert. Terrain diagrams are estimates based on
        Pokopia.cv and Pokopia Map.
      </p>
      <p>
        Pokémon and game artwork belong to their respective owners. This is a
        development edition.
      </p>
    </section>
    <section v-else-if="page === 'Field assistant'" class="panel">
      <h2>Ready with your current stock</h2>
      <p>
        Each option is checked separately. Add several to the calculator to
        check shared stock.
      </p>
      <button v-for="x in readyList" @click="open(x.id)">
        <Sprite :d="x" />{{ x.name }}</button
      ><button v-if="!readyList.length" @click="go('Items')">
        Update inventory
      </button>
      <h2>Find a resource or helper</h2>
      <div class="bar">
        <input v-model="q" placeholder="Item or specialty" /><button
          v-for="x in [...friends, ...section('Items')]
            .filter(
              (x) =>
                q &&
                [x.name, ...(x.skills || [])]
                  .join(' ')
                  .toLowerCase()
                  .includes(q.toLowerCase()),
            )
            .slice(0, 15)"
          @click="open(x.id)"
        >
          {{ x.name }}
        </button>
      </div>
    </section>
    <div v-else-if="page === 'Mosslax'" class="flavors">
      <section
        v-for="[title, color, rows, effects] in boosts"
        :style="{ '--flavor': color }"
        class="flavor panel"
      >
        <h2>{{ title }}</h2>
        <div v-for="(row, i) in rows" class="tier">
          <div class="foods">
            <button v-for="f in row.split('|').map(food)" @click="open(f.id)">
              <Sprite :d="f" :size="46" />{{ f.name }}
              <span v-if="f.tool" class="mini"
                ><Sprite :d="db[f.tool]" :size="17" /><template
                  v-for="[k] in f.variants[0].need"
                  ><Sprite v-if="db[k].icon" :d="db[k]" :size="17" /><small
                    v-else
                    >?</small
                  ></template
                ></span
              >
            </button>
          </div>
          <strong>{{ effects[i] }}</strong>
        </div>
      </section>
    </div>
    <template v-else>
      <div class="bar" v-if="page === 'Calculator'">
        <button
          v-for="k in [
            'Combined',
            'Crafting',
            'Habitat Dex',
            'Cooking',
            'Housing',
          ]"
          :class="{ active: tab === k }"
          @click="tab = k"
        >
          {{ k }}
        </button>
      </div>
      <div class="bar" v-if="page === 'Cooking'">
        <button @click="go('Mosslax')">Mosslax guide</button
        ><button
          v-for="(color, k) in meals"
          :style="{ borderBottom: '4px solid ' + color }"
          @click="filters.cat = filters.cat === k ? '' : k"
        >
          {{ k }}
        </button>
      </div>
      <div class="panel filters">
        <div class="bar">
          <input
            type="search"
            placeholder="Search by name or number"
            v-model="q"
          /><select v-for="o in options.slice(0, 2)" v-model="filters[o.k]">
            <option :value="undefined">{{ o.name }}</option>
            <option v-for="v in o.values">{{ v }}</option>
          </select>
          <label
            v-if="
              ['Cooking', 'Crafting', 'Habitat Dex', 'Housing'].includes(page)
            "
            ><input type="checkbox" v-model="filters.ready" /> In stock</label
          ><label v-if="page === 'Habitat Dex'"
            ><input type="checkbox" v-model="filters.left" /> Missing
            friends</label
          >
          <button
            @click="
              filters = {};
              q = '';
              status = 'All';
            "
          >
            Clear
          </button>
        </div>
        <details>
          <summary>More filters</summary>
          <div class="bar">
            <select v-for="o in options.slice(2)" v-model="filters[o.k]">
              <option :value="undefined">{{ o.name }}</option>
              <option v-for="v in o.values">{{ v }}</option></select
            ><label
              ><input type="checkbox" v-model="filters.favorite" /> Favorites
              only</label
            >
          </div>
        </details>
      </div>
      <div class="bar">
        <button
          v-for="k in ['All', 'Pending', 'Completed']"
          @click="status = k"
          :class="{ active: status === k }"
        >
          {{ k }} ·
          {{
            k === "All"
              ? base.length
              : base.filter((x) => done(x) === (k === "Completed")).length
          }}</button
        ><button v-if="labels[page] && results.length" @click="batch">
          Mark {{ results.length }}…
        </button>
      </div>
      <div :class="{ split: page === 'Calculator' }">
        <div>
          <div
            class="grid"
            :class="{
              dense: ['Items', 'Crafting', 'Calculator'].includes(page),
            }"
          >
            <article
              class="panel card"
              :class="{ finished: done(x) }"
              v-for="x in results.slice(0, limit)"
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
                  v-if="x.icon"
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
                    x.friends ? left(x) + ' new friends' : '',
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
          </div>
          <button
            v-if="results.length > limit"
            class="wide"
            @click="limit += 60"
          >
            Load more
          </button>
          <p v-if="!results.length">No entries to show.</p>
        </div>
        <aside v-if="page === 'Calculator'" class="panel">
          <h2>My plan · {{ total }}</h2>
          <div class="line" v-for="(n, id) in s.queue">
            <button @click="open(id)">{{ db[id].name }}</button
            ><input
              type="number"
              min="1"
              :value="n"
              @change="s.queue[id] = quantity($event.target.value) || 1"
            /><button @click="delete s.queue[id]"><X /></button>
          </div>
          <label
            ><input type="checkbox" v-model="s.expand" /> Expand intermediate
            recipes</label
          >
          <p v-if="calc.cycles.length">
            Recipe loop detected. Repeated ingredients shown as missing.
          </p>
          <template
            v-for="(name, k) in {
              raw: 'Still needed',
              used: 'From stock',
              made: 'Batches to make',
            }"
            ><h3>{{ name }}</h3>
            <div class="line" v-for="(n, id) in calc[k]">
              <button @click="open(id)">
                <Sprite :d="db[id]" :size="32" />{{ db[id].name }}</button
              >× {{ n }}
            </div></template
          >
          <p>Simulation only. Your stock stays unchanged.</p>
          <div class="bar">
            <input v-model="project" placeholder="Project name" /><button
              @click="saveProject"
            >
              Save</button
            ><button @click="s.queue = {}">Clear plan</button>
          </div>
          <button v-for="x in s.projects" @click="restoreProject(x)">
            Open {{ x.name }}
          </button>
        </aside>
      </div>
    </template>
    <footer>
      Pokopia Guide · Private preview ·
      <button @click="go('Sources')">Data & credits</button
      ><button @click="go('Backup & sync')">{{ offline }}</button>
    </footer>
  </main>
  <div
    class="shade"
    v-if="d"
    @click.self="
      selected = null;
      stack = [];
    "
  >
    <section class="detail panel" role="dialog" aria-modal="true">
      <div class="line">
        <button @click="close"><ArrowLeft /> Back</button
        ><small>{{ d.section }} · {{ d.cat }}</small
        ><button
          @click="
            selected = null;
            stack = [];
          "
          aria-label="Close"
        >
          <X />
        </button>
      </div>
      <div class="line">
        <Sprite :d="d" :size="110" />
        <div>
          <h2>{{ d.name }} {{ d.form }}</h2>
          <div class="tags">
            <span
              v-for="v in [
                ...(d.types || []),
                d.env,
                d.flavor,
                ...(d.skills || []),
              ].filter(Boolean)"
              >{{ v }}</span
            >
          </div>
        </div>
      </div>
      <div class="bar">
        <label v-if="d.section === 'Pokédex'"
          ><input type="checkbox" v-model="s.flags[reg(d)]" />Registered</label
        ><label v-for="k in labels[d.section]"
          ><input type="checkbox" v-model="s.flags[d.id + k]" />{{ k }}</label
        ><label
          ><input type="checkbox" v-model="s.flags['fav' + d.id]" />
          Favorite</label
        >
      </div>
      <p v-if="d.desc || db[d.item]?.desc">{{ d.desc || db[d.item]?.desc }}</p>
      <p v-if="d.source">Source · {{ d.source }}</p>
      <div v-if="d.section === 'Items'" class="bar">
        In stock
        <input
          type="number"
          min="0"
          :value="s.stock[d.id] || 0"
          @change="s.stock[d.id] = quantity($event.target.value)"
        /><button v-if="d.recipe" @click="open(d.recipe)">View recipe</button
        ><button
          v-for="t in points"
          @click="
            go('Maps');
            s.area = t.area;
            focus = d.name;
          "
        >
          Map · {{ t.area }}
        </button>
      </div>
      <p v-if="d.section === 'Items' && !points.length && !d.source && !d.desc">
        Origin not confirmed.
      </p>
      <div v-if="d.homes">
        <p>{{ d.times.join(" · ") }}<br />{{ d.weather.join(" · ") }}</p>
        <p>Preferences · {{ d.likes.join(", ") }}</p>
        <p v-if="d.avoid">Dislikes · {{ d.avoid }}</p>
        <p v-if="d.moves.length">Teaches · {{ d.moves.join(", ") }}</p>
        <h3>Habitats by missing materials</h3>
        <button v-for="h in homes" @click="open(h.id)">
          <Sprite :d="h" />{{ h.name }} ·
          {{
            isFinite(shortage(h))
              ? shortage(h) + " missing"
              : "Check conditions"
          }}
        </button>
        <p v-if="!homes.length">No confirmed habitat in this catalog.</p>
        <button
          v-for="a in section('Cooking').filter((x) => x.flavor === d.flavor)"
          @click="open(a.id)"
        >
          <Sprite :d="a" :size="32" />{{ a.name }}
        </button>
      </div>
      <p v-if="d.table">Game text · {{ d.table }} / {{ d.slot }}</p>
      <button v-for="k in d.links" @click="open(k)">
        <Sprite :d="db[k]" />{{ db[k].name }}
      </button>
      <button
        v-if="d.section === 'Items' && !points.length"
        v-for="a in d.areas"
        @click="
          go('Maps');
          s.area = a;
        "
      >
        Explore {{ a }}
      </button>
      <p v-if="d.areas?.length">{{ d.areas.join(" · ") }}</p>
      <template v-if="d.tool"
        ><button @click="open(d.tool)">
          <Sprite :d="db[d.tool]" />{{ db[d.tool].name }}
        </button>
        <p>{{ d.boost }} · {{ d.move }} {{ d.skill ? "· " + d.skill : "" }}</p>
        <p>
          {{
            d.duration
              ? "Surf duration · " + d.duration + " min"
              : "Boost charges · " + d.uses
          }}
        </p>
        <p>
          PP recovery ·
          {{ d.ppRef ? d.ppRef + " (Serebii, unverified)" : "Unconfirmed" }}.
          Community raw PP field · {{ d.rawPP }}. Units unresolved.
        </p></template
      >
      <p v-if="d.helpers">
        {{ d.helpers }} helpers · {{ d.minutes }} min
        {{ d.capacity ? "· " + d.capacity + " residents" : "" }} {{ d.size }}
      </p>
      <button v-for="k in d.kits" @click="open(k)">{{ db[k].name }}</button>
      <template v-if="varOf(d)"
        ><div class="line">
          <h3>Materials · yield {{ varOf(d).batch }}</h3>
          <small>Owned / Needed</small>
        </div>
        <select v-if="d.variants.length > 1" v-model="s.variant[d.id]">
          <option :value="undefined" disabled>Choose alternative</option>
          <option v-for="(v, j) in d.variants" :value="j">
            {{ v.need.map(([k, n]) => db[k].name + " × " + n).join(" + ") }}
          </option>
        </select>
        <template v-for="[k, n] in varOf(d).need"
          ><div class="line">
            <button @click="open(s.choice[d.id + '|' + k] || k)">
              <Sprite :d="db[s.choice[d.id + '|' + k] || k]" :size="40" />{{
                db[s.choice[d.id + "|" + k] || k].name
              }}</button
            ><b>{{ s.stock[s.choice[d.id + "|" + k] || k] || 0 }} / {{ n }}</b>
          </div>
          <select
            v-if="db[k].choices || k === 'i0'"
            v-model="s.choice[d.id + '|' + k]"
          >
            <option :value="undefined">Select {{ db[k].name }}</option>
            <option
              v-for="v in db[k].choices ||
              section('Items')
                .filter((x) => x.cat === 'Food')
                .map((x) => x.id)"
              :value="v"
            >
              {{ db[v].name }}
            </option>
          </select></template
        >
        <div class="bar">
          <button class="primary" @click="add(d.id)">+ Add to calculator</button
          ><button @click="go('Calculator')">View plan</button>
        </div></template
      >
      <template v-if="d.friends"
        ><h3>Attracted Pokémon</h3>
        <div class="line" v-for="k in d.friends">
          <button @click="open(k)">
            <Sprite :d="db[k]" />{{ db[k].name }} {{ db[k].form }}</button
          ><label
            ><input type="checkbox" v-model="s.flags[k + 'Friend']" />
            Friend</label
          >
        </div></template
      >
      <template v-if="links.length"
        ><h3>Used in</h3>
        <button v-for="x in links" @click="open(x.id)">
          <Sprite :d="x" :size="32" />{{ x.name }}
        </button></template
      >
    </section>
  </div>
  <div v-if="note" role="status" class="notice">{{ note }}</div>
</template>
