<script setup>
import { inject } from "vue";
import { CheckCircle2, Clock3 } from "lucide-vue-next";
defineProps({x:Object,discovery:Boolean});
const {s,left,complete,track,open} = inject("guide");
</script>
<template>
 <div class="habStatus">
   <button class="habCount" :class="{waiting:left(x),finishedHab:complete(x)}" @click="open(x.id)">
     <CheckCircle2 v-if="complete(x)"/><Clock3 v-else/>
     {{x.friends.length-left(x)}}/{{x.friends.length}} Pokémon
     {{left(x)?' · '+left(x)+' missing':complete(x)?' · Complete':''}}
   </button>
   <div class="habChecks">
     <label v-if="discovery"><input type="checkbox" v-model="s.flags[track(x)]"/>Discovered</label>
     <label><input type="checkbox" v-model="s.flags[x.id+'Built']"/>Built</label>
   </div>
 </div>
</template>
