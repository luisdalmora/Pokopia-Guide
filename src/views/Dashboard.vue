<script setup>
import { ChevronRight } from "lucide-vue-next";
import Sprite from "../components/Sprite.vue";
import { inject } from "vue";
const {
  db,
  section,
  go,
  open,
  left,
  total,
  stats,done,complete,
  lastPage,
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
      <small v-if="a.k==='Habitat Dex'">{{a.n}} discovered · {{section(a.k).filter(complete).length}} complete</small>
    </button>
  </div>
  <section class="discover" v-if="stats.slice(0,2).some(a=>section(a.k).some(x=>!complete(x)))">
    <div v-for="a in stats.slice(0,2)" class="panel">
      <div class="line"><b>{{a.k}} · {{a.k==="Habitat Dex"?section(a.k).filter(x=>!complete(x)).length+" pending":(a.max-a.n)+" missing"}}</b><button @click="go(a.k)">Open <ChevronRight/></button></div>
      <div class="bar"><button v-for="row in section(a.k).filter(x=>!complete(x)).slice(0,5)" @click="open(row.id)" :title="row.name"><span>{{done(row)?"!":"?"}}</span>#{{String(row.num).padStart(3,'0')}}</button></div>
    </div>
  </section>
</template>
