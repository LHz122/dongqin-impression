<script setup>
import { uploadStart } from '../shared.js'
import { computed } from 'vue'
const props=defineProps(['item'])
const tile=computed(()=>props.item.image<0?-props.item.image-1:props.item.image)
</script>
<template>
  <img v-if="item.upload || item.image>=uploadStart" class="photo custom" :src="item.upload||'/api/photos/'+item.image" :alt="item.title">
  <span v-else role="img" class="photo" :aria-label="item.title"
    :style="{backgroundImage:item.image<0?'url(/new.png)':undefined,backgroundPosition: (tile%3)*50+'% '+Math.floor(tile/3)*50+'%'}"></span>
</template>
