import { ref, reactive, computed } from 'vue'
import {designKey} from '#shared'

export const lineKey=i=>(i.id??i.product_id)+':'+designKey(i.custom)
export const designRequest=ref(null)

export const state = reactive({ user: {}, products: [], cart: [], favorites: [] })
export const money = n => '¥' + (n / 100).toFixed(n % 100 ? 2 : 0)
export const stamp = n => new Date(n).toLocaleString('zh-CN', { hour12: false })
export const total = items => items.reduce((s, p) => s + p.price * p.qty, 0)
export const cart = computed(() =>
  state.cart
    .map(i => {
      const prod = state.products.find(p => p.id === i.id)
      return prod ? { ...prod, qty: i.qty, custom:i.custom } : null
    })
    .filter(Boolean)
)
export const count = computed(() => cart.value.reduce((s, i) => s + i.qty, 0))
export const cartPulse = ref(0)
export const modal = ref('')
export const toast = ref(null)
export const busy = ref(false)
export const page = ref('home')
export const query = ref('')
export const filter = ref('全部')
export const sort = ref('推荐排序')
export const productId = ref(null)
export const quantity = ref(1)
export const checkoutLines = ref([])
export const checkoutFromCart = ref(false)
export const current = computed(() => state.products.find(p => p.id === productId.value))
export const isAdmin = computed(() => state.user.role === 'admin')
export const labels = {
  home: '首页',
  catalog: '全部商品',
  favorites: '我的收藏',
  orders: '我的订单',
  manage: '管理后台'
}
export const reloadKey = ref(0)

let timeout
export function notify(text, options = {}) {
  const { type = 'info', actionLabel = '', onAction = null, duration } = options
  const ms = duration ?? (actionLabel ? 5400 : 3000)
  toast.value = { text, type, actionLabel, onAction }
  clearTimeout(timeout)
  timeout = setTimeout(() => {
    toast.value = null
  }, ms)
}

export function dismissToast() {
  clearTimeout(timeout)
  toast.value = null
}

export function runToastAction() {
  const fn = toast.value?.onAction
  dismissToast()
  if (fn) fn()
}

export async function api(path, body) {
  let res
  try {
    res = await fetch(
      '/api/' + path,
      body === undefined
        ? {}
        : {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
          }
    )
  } catch {
    throw new Error('网络连接异常，请重试')
  }
  let data = {}
  try {
    data = await res.json()
  } catch {
    if (!res.ok) throw new Error('服务响应异常，请重试')
  }
  if (!res.ok) throw new Error(data.error || '操作失败，请重试')
  return data
}

export async function refresh() {
  Object.assign(state, await api('state'))
}

export async function mutate(path, body, done, opts = {}) {
  if (busy.value) return
  busy.value = true
  try {
    const result = await api(path, body)
    await refresh()
    if (done) done(result)
  } catch (e) {
    const prefix = opts.errorPrefix ? opts.errorPrefix + '：' : ''
    notify(prefix + (e.message || '操作失败'), {
      type: 'error',
      actionLabel: '重试',
      onAction: () => mutate(path, body, done, opts),
      duration: 6000
    })
    try {
      await refresh()
    } catch {
      // ignore secondary refresh failure
    }
  } finally {
    busy.value = false
  }
}

let resume
export function login(next) {
  resume = next
  modal.value = 'auth'
}

export function authenticated() {
  modal.value = ''
  notify('欢迎回来，' + state.user.name, { type: 'success' })
  if (isAdmin.value) navigate('manage')
  else if (resume) resume()
  resume = null
}

export function navigate(dest, search = '', category = '全部') {
  if (dest === 'orders' && !state.user.name) return login(() => navigate('orders'))
  if (dest === 'product') {
    if (!productId.value || !state.products.find(p => p.id === productId.value)) {
      dest = 'catalog'
    }
  } else if (!labels[dest] || (dest === 'manage' && !isAdmin.value)) {
    dest = 'home'
  }
  modal.value = ''
  page.value = dest
  query.value = search
  filter.value = category
  sort.value = '推荐排序'
  let hash = '#/' + dest
  if (dest === 'product' && productId.value) {
    hash += '?id=' + encodeURIComponent(productId.value)
  } else if (search) {
    hash += '?q=' + encodeURIComponent(search)
  }
  if (location.hash !== hash) history.pushState(null, '', hash)
  reloadKey.value++
  window.scrollTo({top:0,behavior:'instant'})
}

export function route() {
  designRequest.value=null
  const [path, params] = location.hash.slice(2).split('?')
  const searchParams = new URLSearchParams(params)
  if (path === 'product') {
    const id = Number(searchParams.get('id'))
    if (id && state.products.find(p => p.id === id)) {
      productId.value = id
      quantity.value = 1
      navigate('product')
      return
    }
    navigate('catalog')
    return
  }
  navigate(path || 'home', searchParams.get('q') || '')
}

export function show(p,customize=false) {
  designRequest.value={custom:p.custom,open:customize===true}
  quantity.value = 1
  productId.value = p.id
  navigate('product')
}

export function startCheckout(items, fromCart = false) {
  const go = () => {
    checkoutFromCart.value = fromCart
    if (fromCart) {
      const ids = items.map(lineKey)
      checkoutLines.value = cart.value.filter(i => ids.includes(lineKey(i)) && i.active && i.qty <= i.stock)
      if(checkoutLines.value.length!==ids.length){
        modal.value='cart'
        notify('购物袋已变化，请重新确认商品与数量')
        return
      }
    } else {
      checkoutLines.value = items
    }
    if (!checkoutLines.value.length) {
      modal.value = 'cart'
      return
    }
    modal.value = 'checkout'
  }
  if (state.user.name) go()
  else login(go)
}

export const liked = p => state.favorites.includes(p.id)

export function heart(p) {
  const on = !liked(p)
  return mutate(
    'favorite',
    { id: p.id, on },
    () => {
      if (on) {
        notify(`已收藏「${p.title}」（共 ${state.favorites.length} 件）`, {
          type: 'success',
          actionLabel: '查看收藏',
          onAction: () => navigate('favorites')
        })
      } else {
        notify(`已取消收藏「${p.title}」`, {
          type: 'info',
          actionLabel: '撤销',
          onAction: () =>
            mutate(
              'favorite',
              { id: p.id, on: true },
              () => notify(`已恢复收藏「${p.title}」`, { type: 'success' }),
              { errorPrefix: '恢复收藏失败' }
            )
        })
      }
    },
    { errorPrefix: on ? '收藏失败' : '取消收藏失败' }
  )
}

export function add(p, n = 1, openCart = false) {
  const qty = (cart.value.find(c => lineKey(c) === lineKey(p))?.qty || 0) + n
  return mutate(
    'cart',
    { id: p.id, qty, custom:p.custom },
    () => {
      cartPulse.value++
      if (openCart) {
        modal.value = 'cart'
        notify(`已加入「${p.title}」× ${n}（购物袋共 ${count.value} 件）`, { type: 'success' })
      } else {
        notify(`已加入「${p.title}」× ${n}（购物袋共 ${count.value} 件）`, {
          type: 'success',
          actionLabel: '查看购物袋',
          onAction: () => (modal.value = 'cart')
        })
      }
    },
    { errorPrefix: '加入购物袋失败' }
  )
}

export function updateCartQty(item, nextQty) {
  return mutate(
    'cart',
    { id: item.id, qty: nextQty, custom:item.custom },
    () => {
      cartPulse.value++
      notify(`「${item.title}」已更新为 ${nextQty} 件（共 ${count.value} 件）`, {
        type: 'info',
        duration: 2400
      })
    },
    { errorPrefix: '修改数量失败' }
  )
}

export function removeFromCart(item) {
  const snapshot = { id: item.id, title: item.title, qty: item.qty, custom:item.custom }
  return mutate(
    'cart',
    { id: snapshot.id, qty: 0, custom:snapshot.custom },
    () => {
      cartPulse.value++
      notify(`已移出「${snapshot.title}」`, {
        type: 'info',
        actionLabel: '撤销',
        onAction: () => {
          const existing = cart.value.find(c => lineKey(c) === lineKey(snapshot))?.qty || 0
          mutate(
            'cart',
            { id: snapshot.id, qty: existing + snapshot.qty, custom:snapshot.custom },
            () => {
              cartPulse.value++
              notify(`已恢复「${snapshot.title}」× ${snapshot.qty}（购物袋共 ${count.value} 件）`, {
                type: 'success'
              })
            },
            { errorPrefix: '撤销移除失败' }
          )
        }
      })
    },
    { errorPrefix: '移除商品失败' }
  )
}
