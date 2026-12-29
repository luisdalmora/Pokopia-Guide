<script setup>
import { computed, inject, ref, watch, nextTick } from "vue";
import { Check, Eye, EyeOff, LayoutGrid, ChevronLeft, ChevronRight, Rows3, Star } from "lucide-vue-next";
import HabitatStatus from "./HabitatStatus.vue";
import Sprite from "./Sprite.vue";
import Filters from "./Filters.vue";
import EntryCard from "./EntryCard.vue";
const {page,group,filters,results,s,track,done,complete,open,limit,labels,meals,q,status,db} = inject("guide");
const reveal=ref(false), cards=ref(false);
const cats=computed(()=>[...new Set(group.value.map(x=>x.cat).filter(Boolean))].map(name=>({name,art:group.value.find(x=>x.cat===name && x.icon!=null)})));
const active=computed(()=>filters.value.cat||'All');
const index=computed(()=>cats.value.findIndex(c=>c.name===active.value)+1);
watch(active,()=>nextTick(()=>{
 const tab=document.querySelector(".bookTabs .picked");
 if(tab)tab.parentElement.scrollLeft=tab.offsetLeft-tab.parentElement.offsetLeft-(tab.parentElement.clientWidth-tab.clientWidth)/2;
}));
function step(dir) {
 const n=cats.value.length+1;
 filters.value.cat=cats.value[(index.value+dir+n)%n-1]?.name;
}
const dex=computed(()=>['Pokédex','Habitat Dex'].includes(page.value));
const gridType=computed(()=>page.value==='Habitat Dex'?'scenes':page.value==='Pokédex'?'creatures':'objects');
const show=x=>reveal.value || done(x) || !['Items','Habitat Dex','Pokédex'].includes(page.value) || q.value.trim().length;
const totals=computed(()=>{
 const keys=[...new Set(group.value.filter(x=>!filters.value.cat||x.cat===filters.value.cat).map(track))];
 return [keys.filter(k=>s.value.flags[k]).length,keys.length]
});
const color=computed(()=>meals[active.value]||({'Habitat Dex':'#dc5666','Pokédex':'#dc5666',Items:'#249e93',Crafting:'#db8f16',Cooking:'#bb637c',Housing:'#8380c9'})[page.value]);
</script>
<template>
<section class="album" :style="{'--tab':color}">
 <div class="bookHeading">
  <h1>{{page}}</h1>
  <strong>{{totals[0]}} / {{totals[1]}} {{dex ? (page==='Pokédex'?'registered':'discovered') : labels[page].at(-1).toLowerCase()}}</strong>
  <strong v-if="page==='Habitat Dex'">{{ group.filter(x=>(!filters.cat||filters.cat===x.cat)&&complete(x)).length }} complete</strong>
  <div class="bookActions">
   <button v-if="!cards && (dex || page==='Items')" @click="reveal=!reveal" :aria-pressed="reveal"><EyeOff v-if="reveal"/><Eye v-else/>{{reveal?'Hide missing':'Reveal missing'}}</button>
   <button @click="cards=!cards"><LayoutGrid v-if="cards"/><Rows3 v-else/>{{cards?'Grid':'Cards'}}</button>
  </div>
 </div>
 <div class="bookTabs" v-if="cats.length>1">
  <button :class="{picked:!filters.cat}" @click="filters.cat=undefined" title="All"><LayoutGrid/>All</button>
  <button v-for="c in cats" :key="c.name" :title="c.name" :aria-label="c.name" :class="{picked:active===c.name}" @click="filters.cat=c.name">
   <Sprite :d="c.art" :size="32"/><span>{{c.name}}</span>
  </button>
 </div>
 <div class="bookRibbon">
  <button aria-label="Previous category" @click="step(-1)"><ChevronLeft/></button>
  <strong>{{active}}</strong>
  <button aria-label="Next category" @click="step(1)"><ChevronRight/></button>
 </div>
 <div class="bookSheet">
  <div class="filterRow"><Filters :compact="true"/><slot /></div>
  <div v-if="cards" class="grid"><EntryCard v-for="x in results.slice(0,limit)" :key="x.id" :x="x"/></div>
  <div v-else class="tiles" :class="gridType">
   <article v-for="x in results.slice(0,limit)" :key="x.id" class="cell" :class="{obtained:done(x)}">
    <button class="object" :aria-label="'Open '+x.name+' '+(x.form||'')" :title="x.name" @click="open(x.id)">
     <span v-if="!show(x)" class="mystery">?</span>
     <Sprite v-else-if="x.icon!=null" :d="x" :size="gridType==='scenes'?170:dex?86:64"/>
     <span v-else class="noArt">{{x.name}}</span>
     <span v-if="x.num" class="number">#{{String(x.num).padStart(3,'0')}}</span>
     <span v-if="s.flags['fav'+x.id]" class="fav"><Star fill="#ffd458"/></span>
     <span class="hoverName">{{show(x)?x.name:'???'}}</span>
     <span v-if="page==='Items' && s.stock[x.id]" class="qty">×{{s.stock[x.id]}}</span>
    </button>
    <label class="checkDot" v-if="!x.friends" :title="labels[page] && (page==='Pokédex'?'Registered':page==='Habitat Dex'?'Discovered':labels[page].at(-1))">
     <input type="checkbox" :aria-label="'Toggle '+x.name" v-model="s.flags[track(x)]"/><Check v-if="done(x)"/>
    </label>
    <HabitatStatus v-if="x.friends" :x="x" discovery/>
   </article>
  </div>
  <button v-if="results.length>limit" class="wide" @click="limit+=120">Load more · {{results.length-limit}} left</button>
  <p v-if="!results.length">No matches. Try a different category or clear filters.</p>
 </div>
</section>
</template>
