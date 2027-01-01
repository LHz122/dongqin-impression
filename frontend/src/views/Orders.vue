<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { PackageOpen, RefreshCw } from 'lucide-vue-next'
import { statuses, pickup, paymentWindow, designLabel } from '#shared'
import { money, stamp, modal, api, mutate, busy, notify, navigate, lineKey } from '../stores/shop.js'
import { pay } from '../stores/payment.js'

const props = defineProps({ manage: Boolean })
const orders = ref([])
const status = ref('全部')
const find = ref('')
const focus = ref({})
const code = ref('')

const list = computed(() =>
  orders.value.filter(
    o =>
      (status.value === '全部' || o.status === status.value) &&
      (o.id + o.contact + o.phone + o.items.map(i => i.title+designLabel(i.custom)).join(' '))
        .toLowerCase()
        .includes(find.value.toLowerCase())
  )
)

const paid = computed(() =>
  orders.value
    .filter(o => ['待备货', '待自提', '已完成'].includes(o.status))
    .reduce((n, o) => n + o.total, 0)
)

async function load() {
  orders.value = await api(props.manage ? 'manage/orders' : 'orders')
}

let timer
onMounted(async () => {
  timer = setInterval(() => {
    if (!modal.value && !document.hidden) load().catch(() => clearInterval(timer))
  }, 10000)
  await load()
})
onUnmounted(() => clearInterval(timer))

function open(o, type) {
  focus.value = o
  code.value = ''
  modal.value = type
}

async function action(o, type) {
  await mutate('orders/' + o.id, { action: type, code: code.value }, () => {
    modal.value = ''
    notify({ ready: '已备货，顾客可查看取货码', collect: '核销成功', cancel: '已取消订单' }[type])
  })
  await load()
}
</script>

<template>
  <div class="metrics" v-if="manage">
    <div>
      <span>累计收款（模拟）</span>
      <strong>{{ money(paid) }}</strong>
    </div>
    <div v-for="s in ['待备货', '待自提', '已完成']" :key="s">
      <span>{{ s }}</span>
      <strong>{{ orders.filter(o => o.status === s).length }}</strong>
    </div>
  </div>

  <div class="toolbar line">
    <div class="tabs">
      <button
        v-for="s in ['全部', ...statuses]"
        :key="s"
        :class="{ chosen: s === status }"
        @click="status = s"
      >
        {{ s }}
      </button>
    </div>
    <input
      class="right"
      type="search"
      v-model.trim="find"
      :placeholder="manage ? '订单号、取货人或手机' : '订单号或商品名'"
    />
    <button class="icon-square" aria-label="刷新订单" @click="load">
      <RefreshCw :size="16" />
    </button>
  </div>

  <article v-for="o in list" :key="o.id" class="order">
    <div class="line">
      <small>{{ o.id }}</small>
      <small>{{ stamp(o.created) }}</small>
      <span class="order-status right">{{ o.status }}</span>
    </div>

    <div class="entry line" v-for="i in o.items" :key="lineKey(i)">
      <Photo :item="i" />
      <div class="grow">
        <b>{{ i.title }}</b>
        <small v-if="i.custom" class="custom-note">定制 · {{designLabel(i.custom)}}</small>
        <div>
          <small>× {{ i.qty }}</small>
        </div>
      </div>
      <span class="cart-row-price">{{ money(i.price * i.qty) }}</span>
    </div>

    <p v-if="manage" style="margin-top: 12px; font-size: 14px">
      {{ o.contact }} · {{ o.phone }}<template v-if="o.note"> · {{ o.note }}</template>
    </p>
    <div v-else-if="o.code" class="pickup-code-box" style="margin-top: 12px">
      <span class="eyebrow">取货码</span>
      <strong>{{ o.code }}</strong>
      <small>{{ pickup }}</small>
    </div>
    <p v-else-if="o.status === '待付款'" style="margin-top: 12px; font-size: 14px">
      请于 {{ stamp(o.created + paymentWindow) }} 前完成支付
    </p>

    <div class="line wrapline">
      <b>合计 {{ money(o.total) }}</b>
      <button class="link right" @click="open(o, 'history')">订单详情</button>
      <template v-if="manage">
        <button class="primary" v-if="o.status === '待备货'" @click="action(o, 'ready')">
          备货完成
        </button>
        <button class="primary" v-if="o.status === '待自提'" @click="open(o, 'collect')">
          核销取货
        </button>
      </template>
      <template v-else>
        <button
          class="secondary"
          v-if="['待付款', '待备货'].includes(o.status)"
          @click="open(o, 'cancel')"
        >
          取消订单
        </button>
        <button class="primary" v-if="o.status === '待付款'" @click="pay(o)">去支付</button>
      </template>
    </div>
  </article>

  <div v-if="!list.length" class="empty">
    <PackageOpen />
    <p>暂无相关订单</p>
    <button v-if="!manage" class="primary" @click="navigate('catalog')">去逛逛</button>
  </div>

  <Teleport to="#portal" v-if="['collect', 'cancel', 'history'].includes(modal)">
    <form v-if="modal === 'collect'" class="stack" @submit.prevent="action(focus, 'collect')">
      <div>
        <span class="eyebrow">VERIFY PICKUP</span>
        <h2>核销取货</h2>
        <small>{{ focus.id }} · {{ focus.contact }}</small>
      </div>
      <label>
        顾客取货码
        <input
          v-model="code"
          inputmode="numeric"
          pattern="[0-9]{6}"
          maxlength="6"
          required
          placeholder="请输入 6 位取货码"
        />
      </label>
      <button class="primary" :disabled="busy">确认取货</button>
    </form>

    <div v-if="modal === 'cancel'" class="stack">
      <div>
        <span class="eyebrow">CANCEL ORDER</span>
        <h2>确定取消订单？</h2>
      </div>
      <p>取消后商品库存将立即退回；已付款订单将自动完成模拟退款。</p>
      <div class="actions">
        <button class="secondary" @click="modal = ''">保留订单</button>
        <button class="primary" @click="action(focus, 'cancel')">确认取消</button>
      </div>
    </div>

    <div v-if="modal === 'history'" class="stack">
      <div>
        <span class="eyebrow">ORDER TIMELINE</span>
        <h2>订单详情</h2>
      </div>
      <b>{{ focus.id }} · {{ money(focus.total) }}</b>
      <div v-for="i in focus.items.filter(item=>item.custom)" :key="lineKey(i)" class="custom-note">
        {{i.title}} × {{i.qty}} <br/>定制 · {{designLabel(i.custom)}}
      </div>
      <p>
        {{ pickup }}<br />
        {{ focus.contact }}　{{ focus.phone }}
        <template v-if="focus.note"><br />{{ focus.note }}</template>
      </p>
      <div v-for="e in focus.events" :key="e.created + e.message" class="event">
        <small>{{ stamp(e.created) }}</small>
        <div>{{ e.message }}</div>
      </div>
    </div>
  </Teleport>
</template>
