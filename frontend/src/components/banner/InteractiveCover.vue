<script setup>
import {createElement} from 'react'
import {createRoot} from 'react-dom/client'
import {onMounted,onBeforeUnmount,ref,watch,computed} from 'vue'
import Coast from './Coast.tsx'
import {state,modal,navigate,show,sort} from '../../stores/shop.js'
const surface=ref()
let root
const items=computed(()=>state.products.filter(p=>p.active))
function select(id){
  const item=items.value.find(p=>p.id===id)
  if(item)show(item)
}
function browse(newest){
  navigate('catalog')
  if(newest)sort.value='最新上架'
}
function render(){
  root?.render(createElement(Coast,{select,browse,blocked:!!modal.value,items:items.value}))
}
watch([modal,items],render)
onMounted(()=>{root=createRoot(surface.value);render()})
onBeforeUnmount(()=>root?.unmount())
</script>

<template><div ref="surface" class="coast-cover"></div></template>
