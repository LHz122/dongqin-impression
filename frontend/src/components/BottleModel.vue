<script setup>
import {ref,onMounted,onBeforeUnmount,watch} from 'vue'
import {Rotate3D, RotateCcw} from 'lucide-vue-next'
const props=defineProps({progress:{type:Number,default:0},design:Object,detail:Boolean})
const surface=ref(),spin=ref(0),ready=ref(false),failed=ref(false)
let observer,visibility,model,drag,frame,disposed=false,visible=false
function redraw(){
  if(!model||!visible||frame)return
  frame=requestAnimationFrame(()=>{
    frame=0
    model.draw(props.progress,spin.value,props.design)
    ready.value=true
  })
}
function resize(){
  const el=surface.value
  if(!model||!el?.clientWidth||!el.clientHeight)return
  model.resize(el.clientWidth,el.clientHeight,Math.min(2,window.devicePixelRatio||1))
  redraw()
}
function grab(e){
  if(!e.isPrimary||e.button!==0)return
  drag={x:e.clientX,start:spin.value}
  e.currentTarget.setPointerCapture(e.pointerId)
}
function turn(e){
  if(!drag||!e.isPrimary)return
  spin.value=drag.start+(e.clientX-drag.x)*Math.PI*2/Math.max(280,e.currentTarget.clientWidth*.7)
}
watch([spin,()=>props.progress,()=>props.design],redraw,{deep:true})
onMounted(()=>{
  let loading=false
  visibility=new IntersectionObserver(async ([entry])=>{
    visible=entry.isIntersecting
    if(!visible)return
    if(!model&&!loading){
      loading=true
      try{
        const {createBottle}=await import('./bottleScene.js')
        if(disposed)return
        model=createBottle(surface.value,props.detail)
        observer=new ResizeObserver(resize);observer.observe(surface.value);resize()
      }catch(e){failed.value=true;console.error(e)}
    }
    redraw()
  },{rootMargin:'350px'})
  visibility.observe(surface.value)
})
onBeforeUnmount(()=>{
  disposed=true;visibility?.disconnect();observer?.disconnect()
  cancelAnimationFrame(frame);model?.dispose()
})
</script>

<template>
 <div class="bottle-viewport">
   <canvas ref="surface" tabindex="0" role="img" aria-label="听海随行保温杯三维模型，左右拖动或按左右方向键旋转"
     @pointerdown="grab" @pointermove="turn" @lostpointercapture="drag=null"
     @keydown.left.prevent="spin-=.32" @keydown.right.prevent="spin+=.32" @keydown.home.prevent="spin=0"/>
   <span v-if="!ready" class="model-load">{{failed?'模型暂时无法显示':'NEUQ'}}</span>
   <button v-if="ready" class="model-reset" type="button" @click="spin=0" aria-label="重置模型角度">
     <RotateCcw v-if="spin" :size="15"/><Rotate3D v-else :size="17"/>
     {{spin?'恢复正面':'左右拖动旋转'}}
   </button>
 </div>
</template>

<style scoped>
.bottle-viewport{position:relative;width:100%;height:100%;min-width:0}
canvas{display:block;width:100%;height:100%;cursor:grab;touch-action:pan-y pinch-zoom;outline-offset:-4px}
canvas:active{cursor:grabbing}
.model-load,.model-reset{position:absolute;left:50%;transform:translateX(-50%);white-space:nowrap;letter-spacing:.08em;color:inherit;font-size:12px}
.model-load{top:45%;opacity:.7}
.model-reset{bottom:1%;padding:7px 12px;background:rgba(7,20,41,.44);color:#fff;backdrop-filter:blur(10px);border-radius:999px}
</style>
