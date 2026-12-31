<script setup>
import { computed, ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { ArrowRight, Pause, Play, Volume2, VolumeX, Maximize2 } from 'lucide-vue-next'
import { state, navigate, sort, show, modal } from '../../stores/shop.js'

const slides=['东秦印象','听海随行保温杯宣传片','山海上新']
const slide=ref(0),video=ref(),banner=ref()
const bottle=computed(()=>state.products.find(p=>p.id===7 && p.active))
const narrow=window.matchMedia('(max-width: 720px)')
const mobile=ref(narrow.matches)
const paused=ref(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
const muted=ref(true),visible=ref(true),failed=ref(false),manual=ref(false)
let timeout,observer,start
const canPlay=computed(()=>visible.value && !paused.value && !modal.value)
function change(next,byUser=true){
  manual.value=byUser
  failed.value=false
  muted.value=true
  paused.value=false
  if(slide.value===next && next===1) video.value.currentTime=0
  slide.value=next
  schedule()
}
async function schedule(){
  clearTimeout(timeout)
  await nextTick()
  clearTimeout(timeout)
  const film=video.value
  if(!canPlay.value){
    film?.pause()
    return
  }
  if(slide.value===1 && film && !failed.value){
    film.muted=muted.value
    try {await film.play()}
    catch(e){if(e.name==='NotAllowedError') paused.value=true}
  }else timeout=setTimeout(()=>change((slide.value+1)%slides.length,false),8000)
}
function ended(){
  if(manual.value){
    paused.value=true
    video.value.currentTime=13.8
  }else change(2,false)
}
function toggle(){
  if(paused.value && video.value?.currentTime>=13.75)video.value.currentTime=0
  paused.value=!paused.value
}
function sound(){
  muted.value=!muted.value
  video.value.muted=muted.value
  if(paused.value) toggle()
}
function newest(){
  navigate('catalog')
  sort.value='最新上架'
}
function swipe(e){
  if(!start)return
  const dx=e.changedTouches[0].clientX-start.clientX
  if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-start.clientY))
    change((slide.value+(dx<0?1:2))%3)
  start=null
}
function visibility(){visible.value=!document.hidden && inView}
let inView=true
function resize(){mobile.value=narrow.matches}
watch([canPlay,mobile],schedule)
onMounted(()=>{
  observer=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;visibility()})
  observer.observe(banner.value)
  document.addEventListener('visibilitychange',visibility)
  narrow.addEventListener('change',resize)
  schedule()
})
onUnmounted(()=>{
  clearTimeout(timeout)
  observer.disconnect()
  document.removeEventListener('visibilitychange',visibility)
  narrow.removeEventListener('change',resize)
})
</script>

<template>
  <section ref="banner" class="hero" aria-label="首页推荐" aria-roledescription="轮播图"
    @touchstart.passive="start=$event.touches[0]" @touchend.passive="swipe"
    @keydown.left.prevent="change((slide+2)%3)" @keydown.right.prevent="change((slide+1)%3)">
    <div v-if="slide===0" class="copy panel">
      <h1>东秦印象<span>文创</span></h1>
      <p>东北大学秦皇岛分校<span> · </span><br>校园文创商城</p>
      <button class="primary" @click="navigate('catalog')">探索全部文创<ArrowRight :size="18"/></button>
    </div>
    <div v-else-if="slide===1" class="film panel">
      <video v-if="!failed" :key="mobile" ref="video" :src="mobile?'/tide-mobile.mp4':'/tide.mp4'"
        playsinline :muted="muted" @ended="ended" @error="failed=true;schedule()"
        aria-label="听海随行保温杯，15 秒商品宣传片" @click="toggle"></video>
      <div v-else class="fallback">
        <Photo v-if="bottle" :item="bottle"/><b>听海随行保温杯</b>
        <a href="/tide.mp4" target="_blank" rel="noopener">打开宣传片</a>
      </div>
      <button v-if="bottle" class="shop-spot" @click="show(bottle)">查看同款<ArrowRight :size="16"/></button>
    </div>
    <div v-else class="new-panel panel">
      <div class="copy">
        <h1>山海上新</h1>
        <p>把海边的好心情带回去</p>
        <button class="primary" @click="newest">选购新品<ArrowRight :size="18"/></button>
      </div>
    </div>
    <div class="dots">
      <button v-for="(s,i) in slides" :key="s" :aria-label="'第 '+(i+1)+' 屏，'+s" :aria-current="slide===i?'true':undefined"
        :title="s" @click="change(i)"><i/></button>
    </div>
    <div class="controls">
      <button @click="toggle" :aria-label="paused?'继续播放':'暂停播放'"><Play v-if="paused"/><Pause v-else/></button>
      <template v-if="slide===1 && !failed">
        <button @click="sound" :aria-label="muted?'开启声音':'静音'"><VolumeX v-if="muted"/><Volume2 v-else/></button>
        <button @click="video.requestFullscreen?.() ?? video.webkitEnterFullscreen?.()" aria-label="全屏观看"><Maximize2/></button>
      </template>
    </div>
  </section>
</template>

<style scoped>
.panel{animation:reveal .42s ease both}
@keyframes reveal{from{opacity:.4}to{opacity:1}}
.film,.new-panel,.fallback{position:absolute;inset:0;display:flex;align-items:center}
.new-panel{background:#dbebfa url('/tide.png') center 42% / cover no-repeat}
.new-panel h1{font-size:clamp(52px,5.8vw,84px)}
.film{background:#082349}
video{display:block;width:100%;height:100%;object-fit:fill;cursor:pointer}
video:fullscreen{object-fit:contain;background:black}
.shop-spot{position:absolute;top:67%;left:7.5%;background:white;color:#103657;padding:9px 19px;border-radius:30px;font-size:clamp(13px,1.03vw,16px);box-shadow:0 2px 12px #08244920}
.shop-spot:hover{transform:translateX(3px)}
.fallback{color:white;gap:18px;padding-left:7.5%}
.fallback .photo{width:18%;border-radius:15px}
.fallback a{text-decoration:underline}
.dots,.controls{display:flex;position:absolute;bottom:4.6%;border-radius:30px;color:white;background:#081e3975;backdrop-filter:blur(8px);align-items:center}
.dots{left:50%;transform:translateX(-50%);padding:0 5px}
.dots button{width:25px;height:29px}
.dots i{width:9px;height:9px;border-radius:100%;background:#ffffff75;transition:background .2s,transform .2s}
.dots button[aria-current] i{background:white;transform:scale(1.48)}
.dots button:hover i{background:#fff}
.controls{right:1.55%;padding:0 2px}
.controls button{color:white;width:30px;height:30px;border-radius:50%}
.controls button:hover{background:#ffffff40}
.controls svg{width:15px;height:15px}
@media(max-width:720px){
 .new-panel{background-position:74% center;background-image:linear-gradient(90deg,#dceffbe6,#dceffb80 31%,transparent 58%),url('/tide.png')}
 .new-panel h1{font-size:8vw}
 .new-panel p{width:9em;white-space:normal}
 .shop-spot{left:6.7%;padding:6px 13px;font-size:12px}
 .dots,.controls{bottom:4%;background:#071d376e}
 .dots button{width:20px;height:23px}
 .dots i{width:7px;height:7px}
 .controls button{width:25px;height:25px}
 .controls{right:2.6%}
 .controls svg{width:13px;height:13px}
}
@media(max-width:360px){
 .shop-spot{top:64%;padding:4px 9px}
 .controls button{width:22px;height:22px}
}
@media(prefers-reduced-motion:reduce){.panel{animation:none}}
</style>
