<script setup>
import { uploadStart } from '#shared'
import { computed } from 'vue'
const props=defineProps(['item'])
// 样图雪碧图：0–8 用 products.png，-1–-9 用 new.png，-10 起用 products-2027.png；9 起为用户上传图。
const tile=computed(()=>props.item.image<0?-props.item.image-1:props.item.image)
const sheet=computed(()=>props.item.image<=-10?'/products-2027.png':props.item.image<0?'/new.png':undefined)
const cell=computed(()=>props.item.image<=-10?tile.value-9:tile.value)
</script>
<template>
  <img v-if="item.upload || item.image>=uploadStart" class="photo custom" :src="item.upload||'/api/photos/'+item.image" :alt="item.title">
  <span v-else role="img" class="photo" :aria-label="item.title"
    :style="{backgroundImage:sheet?`url(${sheet})`:undefined,backgroundPosition: (cell%3)*50+'% '+Math.floor(cell/3)*50+'%'}"></span>
</template>
