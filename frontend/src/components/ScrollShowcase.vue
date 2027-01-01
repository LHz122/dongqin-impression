<script setup>
import {ref,computed,onMounted,onBeforeUnmount} from 'vue'
import {ArrowUpRight,ArrowDown,ChevronLeft,ChevronRight} from 'lucide-vue-next'
import {money,show} from '../stores/shop.js'
import BottleModel from './BottleModel.vue'
const props=defineProps({item:{type:Object,required:true}})
const steps=[
  ['听海随行保温杯','雾白杯身，深蓝旋盖。把渤海湾的海风带去下一堂课。','480 mL','随行容量'],
  ['旋开一抹深蓝','轻旋杯盖，露出金属螺纹和不锈钢内胆。','01','旋盖结构'],
  ['海浪绕杯一周','从浅蓝到深蓝，层叠的浪线沿着杯身延伸。左右拖动，看看另一面。','360°','环绕印花']
]
const track=ref(),stage=ref(),progress=ref(0)
const current=computed(()=>Math.min(2,Math.round(progress.value*2)))
const copy=computed(()=>steps[current.value])
const motion=window.matchMedia('(prefers-reduced-motion: reduce), (max-height:620px)')
const simple=ref(motion.matches)
let frame,observer
function schedule(){
 if(simple.value||frame)return
 frame=requestAnimationFrame(()=>{
   frame=0
   const {top,height}=track.value.getBoundingClientRect()
   const rect=stage.value.getBoundingClientRect()
   const offset=parseFloat(getComputedStyle(stage.value).top)||0
   progress.value=Math.max(0,Math.min(1,(offset-top)/Math.max(1,height-rect.height)))
 })
}
function mode(){simple.value=motion.matches;schedule()}
function step(i){
 if(simple.value){progress.value=i/2;return}
 const {top,height}=track.value.getBoundingClientRect()
 const bar=parseFloat(getComputedStyle(stage.value).top)||0
 window.scrollTo({top:window.scrollY+top-bar+(height-stage.value.offsetHeight)*i/2,behavior:'smooth'})
}
function skip(){
 const r=track.value.getBoundingClientRect()
 window.scrollBy({top:r.bottom-64,behavior:simple.value?'instant':'smooth'})
}
onMounted(()=>{
 window.addEventListener('scroll',schedule,{passive:true})
 motion.addEventListener('change',mode)
 observer=new ResizeObserver(schedule);observer.observe(track.value);observer.observe(stage.value)
 schedule()
})
onBeforeUnmount(()=>{
 window.removeEventListener('scroll',schedule);motion.removeEventListener('change',mode)
 cancelAnimationFrame(frame);observer?.disconnect()
})
</script>
<template>
 <section id="explore-3d" ref="track" aria-label="听海随行保温杯三维展示" class="showcase" :class="{simple}">
  <div ref="stage" class="scene">
    <div class="scene-heading">
     <span class="eyebrow">NEUQ　/　DESIGN IN MOTION</span>
     <button type="button" @click="skip">跳过展示 <ArrowDown :size="15"/></button>
    </div>
    <div class="object">
      <div class="plinth"></div>
      <BottleModel :progress="progress"/>
    </div>
    <div class="scene-info">
      <div :key="current" class="scene-copy">
        <span class="spec">{{copy[2]}} <small>{{copy[3]}}</small></span>
        <h2>{{copy[0]}}</h2>
        <p>{{copy[1]}}</p>
      </div>
      <div class="scene-actions">
       <button class="customize" @click="show(props.item,true)">定制这款 · {{money(item.price)}} <ArrowUpRight :size="17"/></button>
       <button @click="show(props.item)">查看商品</button>
      </div>
    </div>
    <div class="scenes">
     <div class="scene-tabs">
       <button v-for="(name,i) in ['整体外观','旋盖细节','海浪纹样']" :key="name" :aria-pressed="current===i" @click="step(i)">
         <i>0{{i+1}}</i>{{name}}
       </button>
       <div class="track-line" :style="{left:(progress*66.666)+'%'}"></div>
     </div>
     <div class="scene-step">
       <span v-if="!simple">向下滚动探索</span>
       <button aria-label="上一处细节" :disabled="current===0" @click="step(current-1)"><ChevronLeft :size="19"/></button>
       <button aria-label="下一处细节" :disabled="current===2" @click="step(current+1)"><ChevronRight :size="19"/></button>
     </div>
    </div>
  </div>
 </section>
</template>
<style scoped>
.showcase{height:240svh;position:relative;scroll-margin-top:var(--nav-h);background:var(--night);color:var(--cream)}
.scene{height:calc(100svh - var(--nav-h));min-height:510px;position:sticky;top:var(--nav-h);isolation:isolate;overflow:hidden;display:grid;grid-template-columns:44% 56%;grid-template-rows:auto minmax(0,1fr) auto;grid-template-areas:'head head' 'info object' 'foot foot';padding:clamp(28px,5vh,60px) 6% 34px;background:radial-gradient(ellipse 44% 72% at 72% 47%,#57799a 0%,#223f60 42%,#0b1d35 73%,#081426 100%)}
.scene-heading,.scenes,.scene-step,.scene-actions{display:flex;align-items:center;justify-content:space-between;gap:12px}
.scene-heading{grid-area:head;border-bottom:1px solid var(--line-dark);padding-bottom:15px;font-size:13px;z-index:2}
.scene-heading .eyebrow{color:#e2c785;letter-spacing:.24em}
.scene-info{grid-area:info;z-index:1}
.scene-copy{animation:copy-in .46s ease-out}
@keyframes copy-in{from{opacity:0;transform:translateY(12px)}}
.spec{font-size:16px;letter-spacing:.09em;font-variant-numeric:tabular-nums;color:#eddba9}
.spec small{font-size:13px;margin-left:10px;color:#eff4ffbd}
h2{color:var(--cream);font-size:clamp(30px,3.8vw,68px);font-weight:350;line-height:1.27;margin:16px 0 18px}
p{font-size:clamp(14px,1.2vw,18px);color:#e0e9f4cc;max-width:26em;line-height:1.9;min-height:4em}
.scene-actions{justify-content:start;gap:24px;margin-top:26px;font-size:14px}
.customize{color:var(--night);background:var(--cream);padding:14px 22px;gap:18px;letter-spacing:.08em;border-radius:10px}
.customize:hover{background:white}
.scene-actions button:last-child{border-bottom:1px solid #d2b577;padding:6px 0}
.object{grid-area:object;min-height:0;position:relative}
.plinth{position:absolute;width:62%;height:9%;bottom:5%;left:19%;border-radius:50%;border:1px solid #a4cfff40;background:radial-gradient(ellipse,#020d2099 0%,transparent 68%);box-shadow:0 0 0 12px #a4cfff09,0 0 0 28px #a4cfff08}
.scenes{grid-area:foot;margin-top:16px;z-index:2}
.scene-tabs{display:flex;width:min(65%,650px);position:relative;border-bottom:1px solid #ffffff3d}
.scene-tabs button{flex:1;justify-content:flex-start;opacity:.6;padding:12px 0;font-size:14px}
.scene-tabs button[aria-pressed=true],.scene-tabs button:hover{opacity:1}
.scene-tabs i{color:#dfbf79;font:normal 12px Arial;letter-spacing:.12em}
.track-line{width:33.333%;height:2px;background:var(--cream);position:absolute;bottom:-1px;border-radius:999px}
.scene-step{font-size:12px;color:#f7f9ffd0}
.scene-step button{height:40px;width:40px;border:1px solid #fff6;border-radius:50%}
button:focus-visible{outline-color:var(--cream)}
.simple{height:auto}
@media(max-width:760px){
 .showcase{height:209svh}
 .showcase.simple{height:auto}
 .scene{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto auto;grid-template-areas:'head' 'object' 'info' 'foot';padding:18px var(--pad-x) calc(18px + env(safe-area-inset-bottom));min-height:555px;background:radial-gradient(ellipse 70% 43% at 54% 31%,#496e96,#112b48 65%,#081426)}
 .scene-heading{font-size:12px;padding-bottom:10px}
 .scene-heading .eyebrow{font-size:10px;letter-spacing:.15em}
 .scene-info{padding-top:8px}
 .spec{font-size:12px}
 .spec small{font-size:11px}
 h2{font-size:27px;margin:4px 0 8px}
 p{font-size:13px;min-height:3.4em;line-height:1.6}
 .scene-actions{margin-top:12px}
 .customize{padding:11px 18px}
 .scene-tabs{width:100%}
 .scene-tabs button{font-size:13px;justify-content:center;gap:5px;min-height:44px}
 .scene-step{display:none}
 .scenes{margin-top:8px}
}
@media(max-height:620px){
 .showcase{height:auto}
 .scene{position:relative;top:0;height:590px}
 .scene-step span{display:none}
}
</style>
