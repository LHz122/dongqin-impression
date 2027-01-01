<script setup>
import { Minus, Plus } from 'lucide-vue-next'
defineProps({
  qty: Number,
  stock: Number,
  compact: Boolean
})
defineEmits(['change'])
</script>

<template>
  <div class="step" :class="{ compact }">
    <button
      type="button"
      aria-label="减少"
      :disabled="qty <= 1 || stock === 0"
      @click="$emit('change', Math.min(qty - 1, stock))"
    >
      <Minus :size="14" />
    </button>
    <span>{{ qty }}</span>
    <button
      type="button"
      aria-label="增加"
      :disabled="qty >= Math.min(stock, 99)"
      @click="$emit('change', qty + 1)"
    >
      <Plus :size="14" />
    </button>
  </div>
</template>
