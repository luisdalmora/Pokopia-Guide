<script setup>
import { Star, ChevronRight, X } from "lucide-vue-next";
import Sprite from "../components/Sprite.vue";
import { inject } from "vue";
const {
  db,
  section,
  s,
  task,
  daily,
  go,
  open,
  d,
  left,
  total,
  stats,done,
  today,
  createTask,
  lastPage,
  recent,
  pendingTasks,
  progressPct,
} = inject("guide");
import ProgressBar from "../components/ProgressBar.vue";
</script>
<template>
  <div class="hero">
    <div>
      <small>MY FIELD GUIDE</small>
      <h1>My Pokopia</h1>
      <p>
        {{ stats[0].n }} registered · {{ stats[1].n }} habitats discovered ·
        {{ total }} in your plan
      </p>
      <button @click="go(lastPage || 'Habitat Dex')">
        {{ lastPage ? "Continue · " + lastPage : "Explore habitats"
        }}<ChevronRight />
      </button>
      <div class="ring" :style="{ '--pct': progressPct + '%' }">
        <strong>{{ progressPct }}%</strong>
      </div>
    </div>
    <div class="art">
      <Sprite :d="db['h1']" :size="158" /><Sprite
        :d="db['p1-0']"
        :size="124"
      /><Sprite :d="db['p4-0']" :size="96" />
    </div>
  </div>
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
      <ProgressBar :a="a" />
    </button>
  </div>
  <section class="discover" v-if="stats.slice(0,2).some(a=>a.max>a.n)">
    <div v-for="a in stats.slice(0,2)" class="panel">
      <div class="line"><b>{{a.k}} · {{a.max-a.n}} missing</b><button @click="go(a.k)">Open <ChevronRight/></button></div>
      <div class="bar"><button v-for="row in section(a.k).filter(x=>!done(x)).slice(0,5)" @click="open(row.id)" :title="row.name"><span>?</span>#{{String(row.num).padStart(3,'0')}}</button></div>
    </div>
  </section>
  <div class="twocol">
    <section class="panel">
      <div class="line">
        <h2>Today · {{ pendingTasks.length }} left</h2>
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
        <h2>Recent favorites</h2>
        <button @click="go('Favorites')">View all</button>
      </div>
      <p v-if="!recent.length">Star an entry to keep it here.</p>
      <button v-for="x in recent" class="wide" @click="open(x.id)">
        <Sprite :d="x" :size="36" />{{ x.name }}
      </button>
    </section>
  </div>
</template>
