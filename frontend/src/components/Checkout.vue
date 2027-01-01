<script setup>
import { ref, computed, watch } from 'vue'
import { MapPin, X, ShoppingBag, CreditCard } from 'lucide-vue-next'
import {
  cart,
  lineKey,
  modal,
  mutate,
  money,
  total,
  count,
  checkoutLines,
  checkoutFromCart,
  startCheckout,
  updateCartQty,
  removeFromCart,
  busy,
  navigate,
  show
} from '../stores/shop.js'
import { pickup, designLabel } from '#shared'
import { pending, pay, confirmPayment } from '../stores/payment.js'
import Step from './Step.vue'

const contact = ref('')
const phone = ref('')
const note = ref('')
const token = crypto.randomUUID()
const available = i => i.active && i.qty <= i.stock
const selected = ref(cart.value.filter(available).map(lineKey))

watch(
  cart,
  (next, prev = []) => {
    const prevIds = new Set(prev.map(lineKey))
    const validIds = new Set(next.filter(available).map(lineKey))
    const kept = selected.value.filter(id => validIds.has(id))
    for (const item of next) {
      const key=lineKey(item)
      if (validIds.has(key) && !prevIds.has(key) && !kept.includes(key)) {
        kept.push(key)
      }
    }
    selected.value = kept
  },
  { deep: true }
)

const chosen = computed(() =>
  cart.value.filter(i => selected.value.includes(lineKey(i)) && available(i))
)
const quantityError=computed(()=>{
  const sums=new Map()
  for(const item of chosen.value){
    const sum=(sums.get(item.id)||0)+item.qty
    const max=Math.min(99,item.stock)
    if(sum>max)return item.title+' 各版本合计最多可选 '+max+' 件'
    sums.set(item.id,sum)
  }
  return ''
})
const chosenCount = computed(() => chosen.value.reduce((s, i) => s + i.qty, 0))

function proceedFromCart() {
  if (!chosen.value.length) return
  startCheckout(chosen.value, true)
}

function order() {
  const items = checkoutLines.value.map(({ id, qty, price, custom }) => ({ id, qty, price, custom }))
  mutate(
    'orders',
    {
      token,
      items,
      fromCart: checkoutFromCart.value,
      contact: contact.value,
      phone: phone.value,
      note: note.value
    },
    o => {
      navigate('orders')
      pay(o)
    },
    { errorPrefix: '提交订单失败' }
  )
}

function demo() {
  contact.value = '东秦同学'
  phone.value = '13800000000'
}
</script>

<template>
  <!-- Slide-Over Cart Drawer -->
  <div v-if="modal === 'cart'" class="cart-shell">
    <div class="cart-head">
      <h2>你的购物袋</h2>
      <span class="cart-badge-pill">{{ count }}</span>
    </div>

    <template v-if="cart.length">
      <div class="cart-items">
        <div class="cart-row" v-for="i in cart" :key="lineKey(i)">
          <input
            :aria-label="'选择' + i.title + designLabel(i.custom)"
            type="checkbox"
            :value="lineKey(i)"
            v-model="selected"
            :disabled="!available(i)"
            style="margin-top: 28px"
          />
          <button @click="show(i)" :aria-label="'查看' + i.title">
            <Photo :item="i" />
          </button>
          <div class="cart-row-body">
            <div class="cart-row-top">
              <div>
                <button class="cart-row-title" @click="show(i)">{{ i.title }}</button>
                <div>
                  <small>{{ i.category }} · 单价 {{ money(i.price) }}</small>
                </div>
              </div>
              <span class="cart-row-price">{{ money(i.price * i.qty) }}</span>
            </div>
            <small class="custom-note" v-if="i.custom">定制 · {{designLabel(i.custom)}}</small>
            <small v-if="!available(i)" class="danger-text">
              {{ !i.active ? '该商品已下架' : '库存不足（仅剩 ' + i.stock + ' 件），请调低数量' }}
            </small>
            <div class="cart-row-actions">
              <Step
                compact
                :qty="i.qty"
                :stock="i.active ? i.stock : 0"
                @change="updateCartQty(i, $event)"
              />
              <button
                class="cart-remove"
                aria-label="移除商品"
                title="移除商品（支持撤销）"
                :disabled="busy"
                @click="removeFromCart(i)"
              >
                <X :size="14" />
                <span>移除</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="cart-footer">
        <small v-if="quantityError" role="alert" class="danger-text">{{quantityError}}</small>
        <div class="cart-subtotal">
          <span>已选 {{ chosenCount }} 件小计</span>
          <strong>{{ money(total(chosen)) }}</strong>
        </div>
        <button
          class="primary"
          style="width: 100%"
          :disabled="!chosen.length || busy || Boolean(quantityError)"
          @click="proceedFromCart"
        >
          去结算（{{ chosenCount }}）
        </button>
      </div>
    </template>

    <div class="empty" v-else style="flex: 1">
      <ShoppingBag />
      <p>购物袋还是空的，去逛逛东秦校园文创吧</p>
      <button class="primary" @click="navigate('catalog')">去逛逛</button>
    </div>
  </div>

  <!-- Checkout Confirmation Modal -->
  <form v-if="modal === 'checkout'" class="stack" @submit.prevent="order">
    <div>
      <span class="eyebrow">CHECKOUT</span>
      <h2>确认订单</h2>
    </div>
    <div class="notice line"><MapPin :size="17" />{{ pickup }}</div>
    <div>
      <div class="entry line" v-for="i in checkoutLines" :key="lineKey(i)">
        <Photo :item="i" />
        <div class="grow">
          <b>{{ i.title }}</b>
          <small class="custom-note" v-if="i.custom">定制 · {{designLabel(i.custom)}}</small>
          <div>
            <small>{{ money(i.price) }} × {{ i.qty }}</small>
          </div>
        </div>
        <span class="cart-row-price">{{ money(i.price * i.qty) }}</span>
      </div>
    </div>
    <div class="line">
      <b>取货信息</b>
      <button type="button" class="right link" @click="demo">填入演示信息</button>
    </div>
    <div class="actions">
      <label>
        取货人
        <input required v-model.trim="contact" maxlength="20" placeholder="姓名或昵称" />
      </label>
      <label>
        联系电话
        <input
          type="tel"
          required
          v-model.trim="phone"
          pattern="1[3-9][0-9]{9}"
          maxlength="11"
          placeholder="11 位手机号"
        />
      </label>
    </div>
    <label>
      订单备注
      <input v-model.trim="note" maxlength="120" placeholder="选填，例如期望自提时间" />
    </label>
    <div class="line" style="padding-top: 12px; border-top: 1px solid var(--border)">
      <span>应付金额</span>
      <strong class="price">{{ money(total(checkoutLines)) }}</strong>
      <button class="primary right" :disabled="busy">提交订单</button>
    </div>
  </form>

  <!-- Simulated Payment Modal -->
  <div v-if="modal === 'payment'" class="stack">
    <div>
      <span class="eyebrow">SIMULATED PAYMENT</span>
      <h2>订单支付</h2>
      <small>订单号：{{ pending.id }}</small>
    </div>
    <strong class="price" style="font-size: 32px">{{ money(pending.total) }}</strong>
    <p>本次为课程设计模拟支付，不会真实扣款。订单提交 30 分钟后未付款将自动取消并释放库存。</p>
    <button class="primary" :disabled="busy" @click="confirmPayment">
      <CreditCard :size="17" />确认模拟支付
    </button>
    <button class="secondary" @click="modal = ''">稍后支付</button>
  </div>
</template>
