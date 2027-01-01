<script setup>
import { ref, computed, onMounted } from 'vue'
import { Plus, RefreshCw } from 'lucide-vue-next'
import { categories, catalog, sampleId } from '#shared'
import { state, refresh, modal, money, busy, mutate, notify } from '../stores/shop.js'

const term = ref('')
const draft = ref({})
const rows = computed(() =>
  state.products.filter(p => (p.title + p.category).toLowerCase().includes(term.value.toLowerCase()))
)

onMounted(refresh)

function edit(p) {
  draft.value = p
    ? { ...p, yuan: p.price / 100 }
    : { category: categories[0], image: 0, active: 1, stock: 1 }
  modal.value = 'edit'
}

function save(p) {
  mutate('manage/product', p, () => {
    modal.value = ''
    notify('商品已更新')
  })
}

function uploadPhoto(event) {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file) return
  if (file.size > 3145728 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
    return notify('请选择 3 MB 以内的 PNG、JPEG 或 WebP 图片')
  const reader = new FileReader()
  const target = draft.value
  reader.onload = () => {
    target.upload = reader.result
  }
  reader.onerror = () => notify('图片读取失败')
  reader.readAsDataURL(file)
}
</script>

<template>
  <div class="toolbar line">
    <button class="primary" style="height: 38px; padding: 0 18px" @click="edit()">
      <Plus :size="16" />新增商品
    </button>
    <input type="search" class="right" v-model.trim="term" placeholder="商品名或分类" />
    <button class="icon-square" aria-label="刷新库存" @click="refresh">
      <RefreshCw :size="16" />
    </button>
  </div>

  <div class="table">
    <div class="row" v-for="p in rows" :key="p.id">
      <Photo :item="p" />
      <b>{{ p.title }}</b>
      <small>{{ p.category }}</small>
      <span>{{ money(p.price) }}</span>
      <span>库存 {{ p.stock }}</span>
      <span class="order-status" style="justify-self: start">{{ p.active ? '在售' : '已下架' }}</span>
      <button class="link" @click="edit(p)">编辑</button>
      <button class="secondary" style="height: 32px; padding: 0 10px; font-size: 12px" @click="save({ ...p, active: 1 - p.active })">
        {{ p.active ? '下架' : '上架' }}
      </button>
    </div>
    <div v-if="!rows.length" class="empty">未找到商品</div>
  </div>

  <Teleport to="#portal" v-if="modal === 'edit'">
    <form class="stack" @submit.prevent="save({ ...draft, price: Math.round(draft.yuan * 100) })">
      <div>
        <span class="eyebrow">CATALOG ITEM</span>
        <h2>{{ draft.id ? '编辑商品' : '新增商品' }}</h2>
      </div>
      <label>
        商品名称
        <input required v-model.trim="draft.title" maxlength="30" />
      </label>
      <div class="actions">
        <label>
          分类
          <select v-model="draft.category">
            <option v-for="c in categories" :key="c">{{ c }}</option>
          </select>
        </label>
        <label>
          单价（元）
          <input required v-model.number="draft.yuan" type="number" step=".01" min=".01" max="99999.99" />
        </label>
        <label>
          库存
          <input required v-model.number="draft.stock" type="number" min="0" max="999999" />
        </label>
      </div>
      <label>
        商品描述
        <textarea required v-model.trim="draft.description" maxlength="300" rows="3"></textarea>
      </label>
      <div class="line upload">
        <Photo :item="draft" />
        <label>
          上传商品图（最大 3 MB）
          <input type="file" accept="image/png,image/jpeg,image/webp" @change="uploadPhoto" />
        </label>
      </div>
      <div class="samples">
        <button
          type="button"
          v-for="(item, i) in catalog"
          :key="i"
          @click="draft.image = sampleId(i); draft.upload = null"
          :class="{ selected: !draft.upload && draft.image === sampleId(i) }"
        >
          <Photo :item="{ image: sampleId(i), title: item[0] }" />
        </button>
      </div>
      <label class="line">
        <input type="checkbox" v-model="draft.active" :true-value="1" :false-value="0" />
        <span>上架销售</span>
      </label>
      <button class="primary" :disabled="busy">保存商品</button>
    </form>
  </Teleport>
</template>
