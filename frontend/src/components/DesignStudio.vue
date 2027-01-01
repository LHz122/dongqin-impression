<script setup>
import { reactive, computed, ref, onMounted, onBeforeUnmount } from 'vue'
import { Check, X, Shuffle } from 'lucide-vue-next'
import { designProblem, printFonts, inkColors } from '#shared'
import DesignPreview from './DesignPreview.vue'
const props=defineProps({item:Object,initial:Object})
const emit=defineEmits(['apply','close'])
const dialog=ref()
const d=reactive(props.initial?{...props.initial}:{name:'',year:String(new Date().getFullYear()),ink:'navy',font:'sans'})
const preview=computed(()=>({...d,name:d.name.trim()||'东秦同学',year:/^\d{4}$/.test(d.year)?d.year:'20XX'}))
const problem=computed(()=>designProblem(d))
const touched=ref(false)
const names=['山海相逢','小秦','听海','向海而行']
function example(){d.name=names[(names.indexOf(d.name)+1)%names.length]}
function apply(){
  touched.value=true
  if(!problem.value)emit('apply',{...d,name:d.name.trim()})
}
let previous
onMounted(()=>{
  previous=document.body.style.overflow
  document.body.style.overflow='hidden'
  dialog.value.showModal()
})
onBeforeUnmount(()=>{
  dialog.value?.close()
  document.body.style.overflow=previous
})
</script>
<template>
 <Teleport to="body">
  <dialog class="design-studio" ref="dialog" @cancel.prevent="emit('close')" @click.self="emit('close')" aria-labelledby="studio-title">
    <div class="studio-layout">
      <div class="mockup">
        <DesignPreview :item="item" :design="preview"/>
        <span>NEUQ　 /　 定制效果预览</span>
      </div>
      <form @submit.prevent="apply" novalidate>
        <button class="dismiss" type="button" aria-label="关闭定制" @click="emit('close')"><X :size="21"/></button>
        <div>
         <span class="eyebrow">PERSONAL EDITION</span>
         <h2 id="studio-title">你的东秦印记</h2>
         <p>{{item.title}} · {{item.id===7?'杯身印字':item.id===3?'封面铭牌':'帆布织标'}} · 不加价</p>
        </div>
        <div class="inputs">
          <label>姓名或昵称
           <input v-model="d.name" maxlength="10" placeholder="最多 10 个字" autocomplete="off" @blur="touched=true"/>
          </label>
          <label>入学年份
           <input v-model="d.year" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="四位年份"/>
          </label>
        </div>
        <button class="idea" type="button" @click="example"><Shuffle :size="14"/>试试示例文字</button>
        <fieldset>
         <legend>字体</legend>
         <div class="options">
          <button v-for="(name,key) in printFonts" type="button" :key="key" :class="{script:key==='serif'}" :aria-pressed="d.font===key" @click="d.font=key">{{ name }}</button>
         </div>
        </fieldset>
        <fieldset>
         <legend>印色</legend>
         <div class="options">
          <button v-for="(ink,key) in inkColors" type="button" :key="key" :aria-pressed="d.ink===key" @click="d.ink=key">
           <i :style="{background:ink.color}"/>{{ ink.name }}
          </button>
         </div>
        </fieldset>
        <small v-if="problem&&touched" role="alert" class="danger-text">{{problem}}</small>
        <small v-else>效果图仅供参考。确认后，每件商品都将使用相同的定制内容。</small>
        <button class="primary"><Check :size="16"/>确认定制</button>
      </form>
    </div>
  </dialog>
 </Teleport>
</template>
<style scoped>
dialog.design-studio{width:min(980px,95vw);max-width:none;max-height:94dvh;padding:0;margin:auto;overflow:auto;border:0;border-radius:22px;background:var(--bg);overscroll-behavior:contain}
.studio-layout{display:grid;grid-template-columns:1.05fr 1fr;position:relative}
.mockup{position:relative;min-height:420px}
.mockup .design-preview{position:absolute;inset:0}
.mockup>span{position:absolute;left:20px;top:18px;font-size:11px;color:white;letter-spacing:.15em;background:#0c213aae;padding:6px 12px;pointer-events:none;border-radius:999px}
form{display:flex;flex-direction:column;gap:20px;padding:46px 34px 34px;min-width:0}
h2{font-weight:400;font-size:30px;margin:5px 0}
p,small{font-size:13px;color:var(--muted)}
.dismiss{position:absolute;top:12px;right:12px;background:var(--bg);width:36px;height:36px;color:var(--ink);border-radius:50%}
.inputs{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(92px,1fr);gap:10px}
.inputs label,legend{font-size:14px;color:var(--ink);font-weight:500}
.inputs input{margin-top:5px;padding:10px}
.idea{align-self:start;margin-top:-10px;color:var(--navy);font-size:13px}
fieldset,legend{border:0;margin:0;padding:0;min-width:0}
.options{display:flex;gap:8px;padding-top:8px}
.options button{border:1px solid var(--border);background:white;font-size:14px;height:45px;flex:1;gap:6px;border-radius:10px}
.options .script{font-family:var(--font-serif);font-size:19px}
.options button[aria-pressed=true]{border-color:var(--navy);box-shadow:inset 0 0 0 1px var(--navy);background:#eff4f8}
.options i{width:13px;height:13px;border-radius:50%}
.danger-text{color:var(--danger)}
@media(max-width:760px){
 dialog.design-studio{width:100%;max-height:100dvh}
 .studio-layout{display:block}
 .mockup{height:clamp(205px,36dvh,345px);min-height:0}
 .mockup>span{top:10px;left:8px;font-size:10px;padding:4px 6px;letter-spacing:.03em}
 form{gap:13px;padding:18px 17px calc(18px + env(safe-area-inset-bottom))}
 h2{font-size:23px;margin:0}
 .eyebrow{display:none}
 .options button{font-size:13px;height:40px}
 .options .script{font-size:17px}
 .idea{margin-top:-6px}
}
</style>
