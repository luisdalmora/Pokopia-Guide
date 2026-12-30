<script setup>
import { ref,watch } from 'vue'
import { terrain } from '../data/fieldMap.mjs'
const props=defineProps(['area','bounds','ceiling'])
const emit=defineEmits(['failure'])
const canvas=ref()
watch(()=>[props.area,props.ceiling,canvas.value],async([area,y,el],_,onCleanup)=>{
 if(!el)return
 const ctrl=new AbortController()
 onCleanup(()=>ctrl.abort())
 try{
  const response=await fetch('/field'+area+'.dat',{signal:ctrl.signal})
  if(!response.ok)throw Error()
  const buf=new Uint8Array(await response.arrayBuffer())
  if(ctrl.signal.aborted)return
  const pixels=terrain(buf,props.bounds,y)
  el.getContext('2d').putImageData(new ImageData(pixels,props.bounds.w,props.bounds.h),0,0)
 }catch{if(!ctrl.signal.aborted)emit('failure')}
},{flush:'post'})
</script>
<template>
 <canvas ref="canvas" :width="bounds.w" :height="bounds.h" aria-hidden="true" style="width:100%;height:100%;image-rendering:pixelated;pointer-events:none;position:absolute;inset:0"></canvas>
</template>
