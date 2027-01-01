<script setup>
import { onMounted, onUnmounted, ref, watch, computed, nextTick } from 'vue'
import { Search, X, Settings, LogOut, Menu, ChevronDown, ArrowUp } from 'lucide-vue-next'
import {
  page,
  labels,
  query,
  count,
  state,
  toast,
  cartPulse,
  runToastAction,
  dismissToast,
  modal,
  login,
  refresh,
  navigate,
  route,
  isAdmin,
  mutate,
  notify,
  reloadKey
} from './stores/shop.js'
import { categories, pickup } from '#shared'
import Storefront from './views/Storefront.vue'
import ProductDetail from './views/ProductDetail.vue'
import Checkout from './components/Checkout.vue'
import Account from './components/Account.vue'
import Orders from './views/Orders.vue'
import Inventory from './views/Inventory.vue'
const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const ready = ref(false)
const term = ref('')
const footerTerm = ref('')
const manageTab = ref('订单管理')
const menu = ref(false)
const searchOpen = ref(false)
const mobileNav = ref(false)
const scrolled = ref(false)
const dialog = ref()
const searchInput = ref()
const mainEl = ref()
const scrollProgress = ref(0)
const scrollY = ref(0)
let progressRaf = 0

// Returning shoppers and product deep links can go straight to the store.
function shouldIntroduce() {
  if (prefersReducedMotion() || !['', '#/home'].includes(location.hash)) return false
  try {
    if (sessionStorage.getItem('dq-welcome')) return false
    sessionStorage.setItem('dq-welcome', '1')
  } catch { return false }
  return true
}
const introPhase = ref(shouldIntroduce() ? 'playing' : 'done')
let introTimers = []
function finishIntro() {
  if (introPhase.value !== 'playing') return
  introPhase.value = 'leaving'
  introTimers.push(
    setTimeout(() => {
      introPhase.value = 'done'
      if (!modal.value) document.body.style.overflow = ''
      window.removeEventListener('keydown', finishIntro)
    }, 650)
  )
}
function startIntro() {
  if (introPhase.value !== 'playing') return
  document.body.style.overflow = 'hidden'
  window.addEventListener('keydown', finishIntro)
  introTimers.push(setTimeout(finishIntro, 1950))
}

const overHero = computed(
  () => page.value === 'home' && !scrolled.value && !searchOpen.value && !mobileNav.value
)

watch(query, q => (term.value = q))
watch(page, async () => {
  if (prefersReducedMotion()) return
  await nextTick()
  mainEl.value?.animate(
    [
      { opacity: 0, transform: 'translateY(16px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ],
    { duration: 380, easing: 'cubic-bezier(.22, 1, .36, 1)' }
  )
})
watch(reloadKey, () => {
  term.value = query.value
  menu.value = false
  mobileNav.value = false
  searchOpen.value = false
  manageTab.value = '订单管理'
})
watch(
  modal,
  v => {
    if (!dialog.value) return
    if (v) {
      if (!dialog.value.open) dialog.value.showModal()
      dialog.value.scrollTop = 0
    } else if (dialog.value.open) {
      dialog.value.close()
    }
    document.body.style.overflow = v ? 'hidden' : ''
    menu.value = false
    mobileNav.value = false
  },
  { flush: 'post' }
)

function onScroll() {
  scrollY.value = window.scrollY
  scrolled.value = window.scrollY > 12
  if (progressRaf) return
  progressRaf = requestAnimationFrame(() => {
    progressRaf = 0
    const max = document.documentElement.scrollHeight - window.innerHeight
    scrollProgress.value = max > 0 ? Math.min(1, window.scrollY / max) : 0
  })
}

onMounted(async () => {
  startIntro()
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
  await refresh()
  ready.value = true
  route()
  window.addEventListener('popstate', route)
})

onUnmounted(() => {
  introTimers.forEach(clearTimeout)
  window.removeEventListener('keydown', finishIntro)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('popstate', route)
})

// Back-to-top appears after roughly one screen of scrolling; it stays
// hidden during the intro overlay and while any modal (cart drawer,
// auth, checkout) is open so it never floats over those layers.
const showBackToTop = computed(
  () => scrollY.value > 600 && introPhase.value === 'done' && !modal.value
)
function backToTop() {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}

async function toggleSearch() {
  searchOpen.value = !searchOpen.value
  mobileNav.value = false
  menu.value = false
  if (searchOpen.value) {
    await nextTick()
    searchInput.value?.focus()
  }
}

function submitSearch(value) {
  const kw = value.trim()
  searchOpen.value = false
  navigate('catalog', kw)
}

// Logout must never be swallowed by mutate()'s global busy guard:
// if any earlier request is still in flight, mutate() returns silently
// and the admin session appears impossible to exit. Call the API
// directly, always close the menu, and always tell the user the result.
async function logout() {
  menu.value = false
  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' })
    })
    if (!res.ok) throw new Error('退出失败，请重试')
    await refresh()
    navigate('home')
    notify('已退出登录', { type: 'success' })
  } catch (e) {
    notify(e.message || '退出失败，请重试', { type: 'error', duration: 6000 })
  }
}
</script>

<template>
  <div
    v-if="introPhase !== 'done'"
    class="intro-overlay"
    :class="{ leaving: introPhase === 'leaving' }"
    aria-hidden="true"
    @click="finishIntro"
  >
    <div class="intro-stage">
      <div class="intro-emblem-wrap">
        <svg class="intro-ring" viewBox="0 0 200 200" fill="none" aria-hidden="true">
          <circle class="intro-ring-track" cx="100" cy="100" r="96" pathLength="100" />
          <circle class="intro-ring-line" cx="100" cy="100" r="96" pathLength="100" />
        </svg>
        <img class="intro-emblem" src="/neu.png" alt="" />
      </div>
      <div class="intro-wordmark" aria-hidden="true">
        <span v-for="(ch, i) in 'NEUQ'" :key="i" :style="{ '--i': i }">{{ ch }}</span>
      </div>
      <div class="intro-rule" aria-hidden="true"></div>
      <p class="intro-sub">东 秦 印 象</p>
    </div>
  </div>

  <header class="site-header" :class="{ 'over-hero': overHero, scrolled }" @click="menu = false">
    <div class="scroll-progress" aria-hidden="true"><span :style="{ transform: `scaleX(${scrollProgress})` }"></span></div>
    <div class="bar">
      <a class="brand-mark" href="#/home" @click.prevent="navigate('home')">
        <img src="/neu.png" alt="东北大学校徽" />
        <span class="brand-wordmark">NEUQ</span>
        <span class="brand-sub">东秦印象</span>
      </a>

      <nav class="nav-links" aria-label="主导航">
        <template v-for="(label, key) in labels" :key="key">
          <a
            v-if="key !== 'manage' || isAdmin"
            :class="{ active: page === key || (key === 'catalog' && page === 'product') }"
            :href="'#/' + key"
            @click.prevent="navigate(key)"
          >
            {{ label }}
          </a>
        </template>
      </nav>

      <div class="header-tools">
        <button class="header-action" aria-label="搜索商品" @click.stop="toggleSearch">
          <Search :size="17" />
        </button>

        <div class="account-wrap">
          <button
            class="header-action"
            :aria-label="state.user.name || '登录'"
            @click.stop="state.user.name ? (menu = !menu) : login()"
          >
            <span class="account-name">{{ state.user.name || '登录' }}</span>
            <ChevronDown v-if="state.user.name" :size="14" />
          </button>
          <Transition name="drop">
          <div v-if="menu" class="dropdown" @click.stop>
            <button v-if="isAdmin" @click="navigate('manage')">
              <Settings :size="16" />管理后台
            </button>
            <button @click="navigate('orders')">我的订单</button>
            <button @click="logout"><LogOut :size="16" />退出登录</button>
          </div>
          </Transition>
        </div>

        <button
          class="header-action cart-trigger"
          :class="{ pulsing: cartPulse > 0 }"
          :key="'cart-' + cartPulse"
          aria-label="购物袋"
          @click="modal = 'cart'"
        >
          <span>购物袋</span>
          <span class="cart-count" :class="{ filled: count > 0 }">{{ count }}</span>
        </button>

        <button
          class="header-action mobile-nav-btn"
          :aria-label="mobileNav ? '关闭菜单' : '打开菜单'"
          @click.stop="mobileNav = !mobileNav; searchOpen = false"
        >
          <X v-if="mobileNav" :size="20" />
          <Menu v-else :size="20" />
        </button>
      </div>
    </div>

    <Transition name="panel">
    <div v-if="searchOpen" class="search-panel" @click.stop>
      <form class="search-form" @submit.prevent="submitSearch(term)">
        <div class="search-input-wrap">
          <Search :size="17" />
          <input
            ref="searchInput"
            type="search"
            v-model="term"
            aria-label="搜索文创商品"
            placeholder="搜索帆布袋、保温杯、钟楼笔记本…"
            maxlength="50"
          />
        </div>
        <button class="primary" type="submit">搜索</button>
        <button class="search-close" type="button" aria-label="关闭搜索" @click="searchOpen = false">
          <X :size="18" />
        </button>
      </form>
    </div>
    </Transition>

    <Transition name="panel">
    <nav v-if="mobileNav" class="mobile-nav-sheet" aria-label="移动端导航" @click.stop>
      <template v-for="(label, key) in labels" :key="key">
        <a
          v-if="key !== 'manage' || isAdmin"
          :class="{ active: page === key }"
          :href="'#/' + key"
          @click.prevent="navigate(key)"
        >
          {{ label }}
        </a>
      </template>
    </nav>
    </Transition>
  </header>

  <main
    ref="mainEl"
    :class="{ 'has-nav-offset': page !== 'home', 'store-home': page === 'home' }"
    @click="menu = false; mobileNav = false"
    v-if="ready"
  >
    <Storefront v-if="['home', 'catalog', 'favorites'].includes(page)" />
    <ProductDetail v-else-if="page === 'product'" :key="reloadKey" />
    <div v-else class="inner-wrap">
      <div class="workspace-head">
        <div>
          <span class="eyebrow">{{ page === 'manage' ? 'STORE ADMINISTRATION' : 'ACCOUNT ORDERS' }}</span>
          <h1>{{ labels[page] }}</h1>
        </div>
        <div v-if="page === 'manage'" class="tabs">
          <button
            v-for="t in ['订单管理', '商品管理']"
            :key="t"
            :class="{ chosen: manageTab === t }"
            @click="manageTab = t"
          >
            {{ t }}
          </button>
          <button @click="logout"><LogOut :size="16" />退出管理员</button>
        </div>
      </div>
      <Inventory v-if="page === 'manage' && manageTab === '商品管理'" />
      <Orders v-else :key="reloadKey" :manage="page === 'manage'" />
    </div>
  </main>

  <footer class="site-footer" v-if="ready">
    <div class="footer-top">
      <div class="footer-brand">
        <a class="brand-mark" href="#/home" @click.prevent="navigate('home')">
          <img src="/neu.png" alt="东北大学校徽" />
          <span class="brand-wordmark">NEUQ</span>
        </a>
        <p>东北大学秦皇岛分校校园文创概念商店。山海、钟楼与四季灵感，凝练于日常器物之中。</p>
      </div>

      <div class="footer-cols">
        <div class="footer-col">
          <h4>Navigate</h4>
          <a href="#/home" @click.prevent="navigate('home')">首页</a>
          <a href="#/catalog" @click.prevent="navigate('catalog')">全部商品</a>
          <a href="#/favorites" @click.prevent="navigate('favorites')">我的收藏</a>
          <a href="#/orders" @click.prevent="navigate('orders')">我的订单</a>
        </div>

        <div class="footer-col">
          <h4>Collections</h4>
          <button v-for="c in categories" :key="c" @click="navigate('catalog', '', c)">
            {{ c }}
          </button>
        </div>

        <div class="footer-col">
          <h4>Info</h4>
          <button @click="state.user.name ? navigate(isAdmin ? 'manage' : 'orders') : login()">
            {{ state.user.name ? (isAdmin ? '进入管理后台' : '个人中心') : '演示账号登录' }}
          </button>
          <button @click="modal = 'cart'">查看购物袋 ({{ count }})</button>
          <small>{{ pickup }}</small>
        </div>
      </div>
    </div>

    <div class="footer-search-block">
      <p>寻找你的东秦限定文创。</p>
      <form class="footer-form" @submit.prevent="submitSearch(footerTerm)">
        <input
          type="search"
          v-model="footerTerm"
          aria-label="页脚快捷搜索"
          placeholder="输入关键词，例如：帆布袋、卫衣、海鸥…"
          maxlength="50"
        />
        <button type="submit">探索商品</button>
      </form>
    </div>

    <div class="footer-wordmark" aria-hidden="true">
      <span>N</span><span>E</span>
      <span class="footer-emblem"><img src="/neu.png" alt="" /></span>
      <span>U</span><span>Q</span>
    </div>

    <div class="footer-bottom">
      <span>© 2027 NEUQ · 东北大学秦皇岛分校软件工程课程设计</span>
      <span>商品数据与支付流程均为本机模拟演示</span>
    </div>
  </footer>

  <button
    type="button"
    class="back-to-top"
    :class="{ visible: showBackToTop }"
    :tabindex="showBackToTop ? 0 : -1"
    :aria-hidden="!showBackToTop"
    aria-label="回到顶部"
    title="回到顶部"
    @click="backToTop"
  >
    <ArrowUp :size="20" />
  </button>

  <dialog
    ref="dialog"
    :class="modal"
    @cancel.prevent="modal = ''"
    @click.self="modal = ''"
  >
    <div class="inside">
      <button class="close-btn" aria-label="关闭" @click="modal = ''"><X :size="20" /></button>
      <Account v-if="modal === 'auth'" />
      <Checkout v-if="['cart', 'checkout', 'payment'].includes(modal)" :key="modal" />
      <div id="portal"></div>
    </div>
  </dialog>

  <Teleport :to="modal ? 'dialog' : 'body'" :key="modal">
    <div v-if="toast" class="toast" :class="'toast-' + toast.type" role="status" aria-live="polite">
      <span class="toast-text">{{ toast.text }}</span>
      <button v-if="toast.actionLabel" type="button" class="toast-action" @click="runToastAction">
        {{ toast.actionLabel }}
      </button>
      <button type="button" class="toast-close" aria-label="关闭提示" @click="dismissToast">
        <X :size="14" />
      </button>
    </div>
  </Teleport>
</template>
