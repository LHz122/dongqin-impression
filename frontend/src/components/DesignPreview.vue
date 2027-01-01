<script setup>
import {inkColors} from '#shared'
import BottleModel from './BottleModel.vue'
defineProps({item:Object,design:Object})
</script>
<template>
  <div class="design-preview">
    <BottleModel v-if="item.id===7" detail :design="design"/>
    <div v-else class="composition" :class="item.id===1?'tote':'book'">
      <Photo :item="item"/>
      <div class="imprint" :style="{color:inkColors[design.ink].color}">
        <span :class="{script:design.font==='serif'}" :style="{fontSize:Math.min(4.7,33/Math.max(1,[...design.name].length))+'cqw'}">{{design.name}}</span>
        <small>NEUQ　/　{{design.year}}</small>
      </div>
    </div>
  </div>
</template>
<style scoped>
.design-preview{height:100%;width:100%;display:grid;place-items:center;overflow:hidden;container-type:size;background:radial-gradient(ellipse 54% 72% at 50% 44%,#456582,#122b48 70%,#0a1b32)}
.composition{position:relative;width:min(100cqw,100cqh);aspect-ratio:1;container-type:inline-size}
.composition .photo{width:100%;height:100%;display:block;object-fit:cover}
.imprint{position:absolute;display:grid;justify-items:center;align-content:center;gap:1cqw;line-height:1.1;white-space:nowrap;width:40%;height:13.8%;background:linear-gradient(107deg,#fffffa,#eee3ca);border:1px solid #f7f0db;box-shadow:0 1cqw 2cqw #0a203443;font-weight:600}
.imprint .script{font-family:var(--font-serif);font-weight:400}
.imprint small{font:600 1.85cqw Georgia;color:inherit;letter-spacing:.15em}
.tote .imprint{left:23%;top:68%;transform:rotate(16deg);outline:1px dashed #ab9479;outline-offset:-.85cqw}
.book .imprint{left:28%;top:58%;transform:rotate(12deg) skewX(-4deg);background:linear-gradient(104deg,#ccb991,#fff4d6 50%,#d8c89d)}
</style>
