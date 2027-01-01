<script setup>
import { computed, defineAsyncComponent, ref, onMounted, onUnmounted } from 'vue'
import {
  ArrowUpRight,
  Heart,
  Plus,
  SearchX,
  SlidersHorizontal,
  ChevronDown,
  X,
  MapPin,
  ShieldCheck,
  Sparkles,
  RotateCcw,
  Play,
  Volume2,
  VolumeX,
  Maximize2
} from 'lucide-vue-next'
import { films as productFilms } from '../data/films.js'

// 影像橱窗播放列表：苹果风发布会成片打头 + 四支单品片
const films = [
  {
    id: 'apple-style',
    productId: null,
    shortName: '重新定义文创',
    title: '重新定义文创',
    tag: 'NEUQ IMPRESSION · KEYNOTE',
    tagline: '这一次，我们重新定义了文创。',
    duration: '0:27',
    src: '/spots/apple-style.mp4',
    poster: '/spots/apple-style-poster.jpg'
  },
  ...productFilms
]
import ScrollShowcase from '../components/ScrollShowcase.vue'
import {customProducts} from '#shared'
import {
  state,
  page,
  labels,
  query,
  filter,
  sort,
  navigate,
  money,
  show,
  liked,
  heart,
  add,
  busy,
  count
} from '../stores/shop.js'

// --- Motion helpers (inlined; no external libraries) ---

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

let revealObserver = null

function getRevealObserver() {
  if (revealObserver) return revealObserver
  revealObserver = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-inview')
          revealObserver.unobserve(entry.target)
        }
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
  )
  return revealObserver
}

/**
 * v-reveal directive: fades/slides the element in the first time it
 * scrolls into view. Optional numeric value = stagger index.
 * Usage: v-reveal  or  v-reveal="index"
 */
const vReveal = {
  mounted(el, binding) {
    el.classList.add('reveal')
    const index = typeof binding.value === 'number' ? binding.value : 0
    if (index > 0) {
      el.style.setProperty('--reveal-delay', `${Math.min(index, 8) * 70}ms`)
    }
    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      el.classList.add('is-inview')
      return
    }
    getRevealObserver().observe(el)
  },
  unmounted(el) {
    if (revealObserver) revealObserver.unobserve(el)
  }
}

/**
 * Fly a clone of the product visual along an arc into the header cart.
 * `sourceEl` is the element to clone (product photo / poster img).
 * No-ops gracefully when the cart button or source is missing.
 */
function flyToCart(sourceEl) {
  if (!sourceEl || prefersReducedMotion()) return
  const cartEl =
    document.querySelector('.cart-trigger .cart-count') ||
    document.querySelector('.cart-trigger')
  if (!cartEl) return

  const from = sourceEl.getBoundingClientRect()
  const to = cartEl.getBoundingClientRect()
  if (!from.width || !to.width) return

  const clone = sourceEl.cloneNode(true)
  clone.removeAttribute('id')
  Object.assign(clone.style, {
    position: 'fixed',
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    margin: '0',
    zIndex: '200',
    pointerEvents: 'none',
    borderRadius: '6px',
    overflow: 'hidden',
    objectFit: 'cover',
    boxShadow: '0 18px 44px rgba(16, 33, 54, 0.28)',
    willChange: 'transform, opacity'
  })
  document.body.appendChild(clone)

  const dx = to.left + to.width / 2 - (from.left + from.width / 2)
  const dy = to.top + to.height / 2 - (from.top + from.height / 2)
  const arcLift = Math.min(140, Math.max(56, Math.abs(dy) * 0.28))

  const animation = clone.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 1, borderRadius: '6px' },
      {
        transform: `translate(${dx * 0.52}px, ${dy * 0.52 - arcLift}px) scale(0.42)`,
        opacity: 0.96,
        borderRadius: '18px',
        offset: 0.55
      },
      {
        transform: `translate(${dx}px, ${dy}px) scale(0.1)`,
        opacity: 0.25,
        borderRadius: '999px'
      }
    ],
    { duration: 760, easing: 'cubic-bezier(.22, 1, .36, 1)' }
  )
  const cleanup = () => clone.remove()
  animation.onfinish = cleanup
  animation.oncancel = cleanup
  setTimeout(cleanup, 1200)
}

/** Small particle burst + pop around the favorite (heart) button. */
function heartBurst(buttonEl) {
  if (!buttonEl) return
  buttonEl.classList.remove('heart-pop')
  // Restart the CSS pop animation.
  void buttonEl.offsetWidth
  buttonEl.classList.add('heart-pop')
  setTimeout(() => buttonEl.classList.remove('heart-pop'), 520)

  if (prefersReducedMotion()) return
  const rect = buttonEl.getBoundingClientRect()
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  const colors = ['#153156', '#c8a24a', '#7fa6c9']
  for (let i = 0; i < 10; i++) {
    const dot = document.createElement('span')
    const size = 4 + (i % 3) * 2
    Object.assign(dot.style, {
      position: 'fixed',
      left: `${cx - size / 2}px`,
      top: `${cy - size / 2}px`,
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: '999px',
      background: colors[i % colors.length],
      zIndex: '200',
      pointerEvents: 'none'
    })
    document.body.appendChild(dot)
    const angle = (Math.PI * 2 * i) / 10 + 0.35
    const distance = 30 + (i % 4) * 9
    const anim = dot.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        {
          transform: `translate(${Math.cos(angle) * distance}px, ${
            Math.sin(angle) * distance - 10
          }px) scale(0.2)`,
          opacity: 0
        }
      ],
      { duration: 560, easing: 'cubic-bezier(.22, 1, .36, 1)' }
    )
    const cleanup = () => dot.remove()
    anim.onfinish = cleanup
    anim.oncancel = cleanup
    setTimeout(cleanup, 900)
  }
}

import { categories } from '#shared'

const InteractiveCover = defineAsyncComponent(() => import('../components/banner/InteractiveCover.vue'))

const openPopover = ref('')
const activeFilmId = ref(films[0].id)
const cinemaMuted = ref(true)
const cinemaVideo = ref()
const cinemaFading = ref(false)
const cinemaProgress = ref(0)
const vPlayVisible={
  mounted(el){
    const io=new IntersectionObserver(([e])=>{
      if(!e.isIntersecting) el.pause()
      else if(!prefersReducedMotion()) el.play().catch(()=>{})
    },{threshold:.2})
    io.observe(el)
    el.stopObserving=()=>io.disconnect()
  },
  unmounted(el){el.stopObserving?.();el.pause()}
}
let cinemaFadeTimer = 0

const activeFilm = computed(() => films.find(f => f.id === activeFilmId.value) || films[0])
const activeFilmProduct = computed(() =>
  state.products.find(p => p.id === activeFilm.value.productId)
)
const bottle=computed(()=>state.products.find(p=>p.id===7 && p.active))
function explore3D(){
  document.getElementById('explore-3d')?.scrollIntoView({behavior:prefersReducedMotion()?'instant':'smooth'})
}

function selectCinemaFilm(id) {
  if (id === activeFilmId.value) return
  if (prefersReducedMotion()) {
    activeFilmId.value = id
    cinemaProgress.value = 0
    return
  }
  cinemaFading.value = true
  clearTimeout(cinemaFadeTimer)
  cinemaFadeTimer = setTimeout(() => {
    activeFilmId.value = id
    cinemaProgress.value = 0
    requestAnimationFrame(() => {
      cinemaFading.value = false
    })
  }, 200)
}

function onCinemaTime() {
  const v = cinemaVideo.value
  if (v && v.duration) cinemaProgress.value = v.currentTime / v.duration
}

// --- Motion wrappers: animations fire only after the store confirms success ---
async function onAdd(product, event) {
  const source = event?.currentTarget
    ?.closest('.product-tile')
    ?.querySelector('.tile-media .photo')
  const before = count.value
  await add(product, 1, false)
  if (count.value > before) flyToCart(source)
}

async function onCinemaAdd(event) {
  const product = activeFilmProduct.value
  if (!product) return
  const before = count.value
  await add(product, 1, false)
  if (count.value > before && activeFilm.value.poster) {
    const img = document.createElement('img')
    img.src = activeFilm.value.poster
    const stage = cinemaVideo.value?.getBoundingClientRect()
    if (stage) {
      img.style.width = stage.width + 'px'
      img.style.height = stage.height + 'px'
      // Position via a temporary anchor so flyToCart can measure it.
      Object.assign(img.style, {
        position: 'fixed',
        left: stage.left + 'px',
        top: stage.top + 'px',
        zIndex: '-1',
        opacity: '0',
        pointerEvents: 'none'
      })
      document.body.appendChild(img)
      flyToCart(img)
      setTimeout(() => img.remove(), 100)
    }
  }
}

async function onHeart(product, event) {
  const wasLiked = liked(product)
  await heart(product)
  if (!wasLiked && liked(product)) heartBurst(event?.currentTarget)
  else if (wasLiked && !liked(product)) heartBurst(event?.currentTarget)
}

// Subtle pointer parallax on product imagery (desktop only via CSS hover media).
function onTileMove(event) {
  const el = event.currentTarget
  const rect = el.getBoundingClientRect()
  const x = (event.clientX - rect.left) / rect.width - 0.5
  const y = (event.clientY - rect.top) / rect.height - 0.5
  el.style.setProperty('--mx', x.toFixed(3))
  el.style.setProperty('--my', y.toFixed(3))
}

function onTileLeave(event) {
  event.currentTarget.style.setProperty('--mx', '0')
  event.currentTarget.style.setProperty('--my', '0')
}

function toggleCinemaMute() {
  cinemaMuted.value = !cinemaMuted.value
  if (cinemaVideo.value) {
    cinemaVideo.value.muted = cinemaMuted.value
    cinemaVideo.value.play().catch(() => {})
  }
}

function fullscreenCinema() {
  cinemaVideo.value?.requestFullscreen?.()
}

const sorts = ['推荐排序', '最新上架', '价格从低到高', '价格从高到低']

const storyChapters = [
  {
    code: 'CHAPTER 01',
    title: '清晨去上课',
    story: '八点的早课从背起原色棉帆布袋开始，笔记本里记下新学期的笔记，卡套与笔袋装进通勤的从容。',
    category: '文具纸品',
    ids: [1, 3, 20, 15]
  },
  {
    code: 'CHAPTER 02',
    title: '课间听海风',
    story: '下课穿过林荫道去海边散步，一杯温热随行保温杯或清透冷饮玻璃杯，把渤海湾的浪声留在手边。',
    category: '生活日用',
    ids: [7, 12, 23, 24]
  },
  {
    code: 'CHAPTER 03',
    title: '把东秦留在身旁',
    story: '换季时的学院卫衣、毕业小海鸥与东秦印象礼盒，把红砖钟楼的四季穿成日常记忆，也把告别装进礼盒。',
    category: '服饰箱包',
    ids: [5, 19, 22, 26]
  }
]

const valueProps = [
  {
    icon: MapPin,
    title: '校园自提核销',
    desc: '东秦印象校园文创自提点领取，备货完成后出示 6 位取货码即刻核销。'
  },
  {
    icon: ShieldCheck,
    title: '实时库存校验',
    desc: '提交订单后为你保留 30 分钟库存，请及时完成模拟付款。'
  },
  {
    icon: Sparkles,
    title: '限定山海设计',
    desc: '保温杯、笔记本和帆布袋支持姓名与入学年份定制。'
  },
  {
    icon: RotateCcw,
    title: '无忧模拟退改',
    desc: '待付款或待备货时可取消，已付款的订单将自动模拟退款。'
  }
]

const basePool = computed(() =>
  state.products.filter(
    p =>
      (page.value === 'favorites' ? liked(p) : p.active) &&
      (p.title + p.category + p.description).toLowerCase().includes(query.value.toLowerCase())
  )
)

const categoryCounts = computed(() => {
  const counts = { 全部: basePool.value.length }
  for (const cat of categories) {
    counts[cat] = basePool.value.filter(p => p.category === cat).length
  }
  return counts
})

const list = computed(() => {
  const items = basePool.value.filter(p => filter.value === '全部' || p.category === filter.value)
  if (sort.value === '价格从低到高') items.sort((a, b) => a.price - b.price)
  if (sort.value === '价格从高到低') items.sort((a, b) => b.price - a.price)
  if (sort.value === '最新上架') items.reverse()
  return items
})

const resolvedChapters = computed(() => {
  const activeList = state.products.filter(p => p.active)
  return storyChapters
    .map(ch => {
      const picked = ch.ids.map(id => activeList.find(p => p.id === id)).filter(Boolean)
      return { ...ch, items: picked }
    })
    .filter(ch => ch.items.length > 0)
})

const hasActiveFilters = computed(
  () => filter.value !== '全部' || sort.value !== '推荐排序' || Boolean(query.value)
)

function chooseCategory(cat) {
  filter.value = cat
  openPopover.value = ''
}

function chooseSort(s) {
  sort.value = s
  openPopover.value = ''
}

function resetAllFilters() {
  filter.value = '全部'
  sort.value = '推荐排序'
  openPopover.value = ''
  if (query.value) {
    navigate(page.value === 'favorites' ? 'favorites' : 'catalog', '', '全部')
  }
}

function closePopovers() {
  openPopover.value = ''
}

onMounted(() => window.addEventListener('click', closePopovers))
onUnmounted(() => {
  window.removeEventListener('click',closePopovers)
  clearTimeout(cinemaFadeTimer)
  revealObserver?.disconnect()
})
</script>

<template>
  <!-- HOME: Campus Story + Boutiq Editorial Flow -->
  <template v-if="page === 'home'">
    <div class="coast-reserve"><InteractiveCover /></div>
    <nav class="discover" aria-label="快捷选购">
      <button v-if="bottle" @click="explore3D"><span>01</span> 3D 探索 <ArrowUpRight :size="15"/></button>
      <button v-if="bottle?.stock" @click="show(bottle,true)"><span>02</span> 个性定制 <ArrowUpRight :size="15"/></button>
      <button @click="navigate('catalog')"><span>03</span> 全部商品 <ArrowUpRight :size="15"/></button>
    </nav>

    <!-- Chapter 1 -->
    <section
      v-for="chapter in resolvedChapters.slice(0, 1)"
      :key="chapter.code"
      class="gallery-section story-chapter"
      :aria-label="chapter.title"
    >
      <div class="chapter-head" v-reveal>
        <span class="chapter-index" aria-hidden="true">{{ chapter.code.slice(-2) }}</span>
        <div class="chapter-copy">
          <span class="eyebrow">{{ chapter.code }}</span>
          <h2>{{ chapter.title }}</h2>
          <p class="chapter-story">{{ chapter.story }}</p>
        </div>
        <button class="link chapter-more" @click="navigate('catalog', '', chapter.category)">
          查看「{{ chapter.category }}」全部 <ArrowUpRight :size="15" />
        </button>
      </div>

      <div class="boutiq-grid">
        <article v-for="(p, i) in chapter.items" :key="p.id" class="product-tile" v-reveal="i">
          <button class="tile-media" @mousemove="onTileMove" @mouseleave="onTileLeave" @click="show(p)" :aria-label="'查看' + p.title">
            <Photo :item="p" />
            <span v-if="p.active && p.stock && customProducts.includes(p.id)" class="printable">可定制</span>
            <span v-if="!p.active || !p.stock" class="sold-tag">{{
              p.active ? '暂时售罄' : '已下架'
            }}</span>
          </button>

          <button
            class="tile-like"
            :title="liked(p) ? '取消收藏' : '收藏商品'"
            :aria-label="liked(p) ? '取消收藏' + p.title : '收藏' + p.title"
            :aria-pressed="liked(p)"
            :disabled="busy"
            @click.stop="onHeart(p, $event)"
          >
            <Heart :size="15" :fill="liked(p) ? 'currentColor' : 'none'" />
            <span class="tile-action-label">{{ liked(p) ? '已收藏' : '收藏' }}</span>
          </button>

          <div class="tile-meta">
            <div class="tile-info-col">
              <button class="tile-title" @click="show(p)">{{ p.title }}</button>
              <span class="tile-price">{{ money(p.price) }}</span>
            </div>
            <button
              class="tile-add"
              :title="p.stock && p.active ? '加入购物袋' : '暂不可购'"
              :disabled="!p.stock || !p.active || busy"
              :aria-label="'将' + p.title + '加入购物袋'"
              @click.stop="onAdd(p, $event)"
            >
              <Plus :size="14" />
              <span class="tile-action-label">加购</span>
            </button>
          </div>
        </article>
      </div>
    </section>

    <ScrollShowcase v-if="bottle" :item="bottle" />

    <!-- Chapter 2 -->
    <section
      v-for="chapter in resolvedChapters.slice(1, 2)"
      :key="chapter.code"
      class="gallery-section story-chapter"
      :aria-label="chapter.title"
    >
      <div class="chapter-head" v-reveal>
        <span class="chapter-index" aria-hidden="true">{{ chapter.code.slice(-2) }}</span>
        <div class="chapter-copy">
          <span class="eyebrow">{{ chapter.code }}</span>
          <h2>{{ chapter.title }}</h2>
          <p class="chapter-story">{{ chapter.story }}</p>
        </div>
        <button class="link chapter-more" @click="navigate('catalog', '', chapter.category)">
          查看「{{ chapter.category }}」全部 <ArrowUpRight :size="15" />
        </button>
      </div>

      <div class="boutiq-grid">
        <article v-for="(p, i) in chapter.items" :key="p.id" class="product-tile" v-reveal="i">
          <button class="tile-media" @mousemove="onTileMove" @mouseleave="onTileLeave" @click="show(p)" :aria-label="'查看' + p.title">
            <Photo :item="p" />
            <span v-if="p.active && p.stock && customProducts.includes(p.id)" class="printable">可定制</span>
            <span v-if="!p.active || !p.stock" class="sold-tag">{{
              p.active ? '暂时售罄' : '已下架'
            }}</span>
          </button>

          <button
            class="tile-like"
            :title="liked(p) ? '取消收藏' : '收藏商品'"
            :aria-label="liked(p) ? '取消收藏' + p.title : '收藏' + p.title"
            :aria-pressed="liked(p)"
            :disabled="busy"
            @click.stop="onHeart(p, $event)"
          >
            <Heart :size="15" :fill="liked(p) ? 'currentColor' : 'none'" />
            <span class="tile-action-label">{{ liked(p) ? '已收藏' : '收藏' }}</span>
          </button>

          <div class="tile-meta">
            <div class="tile-info-col">
              <button class="tile-title" @click="show(p)">{{ p.title }}</button>
              <span class="tile-price">{{ money(p.price) }}</span>
            </div>
            <button
              class="tile-add"
              :title="p.stock && p.active ? '加入购物袋' : '暂不可购'"
              :disabled="!p.stock || !p.active || busy"
              :aria-label="'将' + p.title + '加入购物袋'"
              @click.stop="onAdd(p, $event)"
            >
              <Plus :size="14" />
              <span class="tile-action-label">加购</span>
            </button>
          </div>
        </article>
      </div>
    </section>

    <!-- Film Showcase: 4 Original 3D Product Promotional Spots -->
    <section class="cinema-section" aria-label="产品宣传片展映">
      <div class="chapter-head" v-reveal>
        <div class="chapter-copy">
          <span class="eyebrow">NEUQ FILMS · 三维产品影像</span>
          <h2>影像橱窗 · 近看每一处设计细节</h2>
          <p class="chapter-story">
            4 支原创三维商品宣传短片，涵盖保温杯、烫金笔记本、磨砂玻璃杯与山海帆布袋，支持开声欣赏与一键选购同款。
          </p>
        </div>
      </div>

      <div class="cinema-layout" v-reveal>
        <div class="cinema-stage">
          <video
            ref="cinemaVideo"
            :key="activeFilm.id"
            v-play-visible class="cinema-video" :class="{ fading: cinemaFading }" @timeupdate="onCinemaTime"
            :src="activeFilm.src"
            :poster="activeFilm.poster"
            :muted="cinemaMuted"
            preload="none"
            loop
            playsinline
            controls
            :aria-label="activeFilm.title + '官方三维宣传片'"
          />
          <div class="cinema-progress" aria-hidden="true">
            <span :style="{ transform: `scaleX(${cinemaProgress})` }"></span>
          </div>
          <div class="cinema-stage-bar">
            <div class="cinema-stage-info" :key="activeFilm.id">
              <span class="eyebrow">{{ activeFilm.tag }}</span>
              <h3>{{ activeFilm.title }}</h3>
              <p>{{ activeFilm.tagline }}</p>
            </div>
            <div class="cinema-stage-actions">
              <button type="button" class="ghost-btn cinema-icon-btn" @click="toggleCinemaMute">
                <VolumeX v-if="cinemaMuted" :size="16" />
                <Volume2 v-else :size="16" />
                <span>{{ cinemaMuted ? '开启配乐' : '静音' }}</span>
              </button>
              <button type="button" class="ghost-btn cinema-icon-btn" @click="fullscreenCinema">
                <Maximize2 :size="15" />
                <span>全屏</span>
              </button>
              <template v-if="activeFilmProduct">
                <button
                  type="button"
                  class="secondary"
                  style="height: 40px; padding: 0 16px; font-size: 14px"
                  :disabled="!activeFilmProduct.stock || !activeFilmProduct.active || busy"
                  @click="onCinemaAdd($event)"
                >
                  <Plus :size="15" />加入购物袋 · {{ money(activeFilmProduct.price) }}
                </button>
                <button
                  type="button"
                  class="primary"
                  style="height: 40px; padding: 0 18px; font-size: 14px"
                  @click="show(activeFilmProduct)"
                >
                  查看同款 <ArrowUpRight :size="15" />
                </button>
              </template>
            </div>
          </div>
        </div>

        <div class="cinema-playlist" role="tablist" aria-label="宣传片列表">
          <button
            v-for="f in films"
            :key="f.id"
            type="button"
            role="tab"
            class="cinema-card"
            :class="{ active: f.id === activeFilm.id }"
            :aria-selected="f.id === activeFilm.id"
            @click="selectCinemaFilm(f.id)"
          >
            <div class="cinema-thumb">
              <img :src="f.poster" :alt="f.title + '宣传片封面'" />
              <span class="cinema-play-badge">
                <Play :size="12" fill="currentColor" /> {{ f.duration }}
              </span>
            </div>
            <div class="cinema-card-meta">
              <strong>{{ f.title }}</strong>
              <small>{{ f.tagline }}</small>
              <span v-if="state.products.find(p => p.id === f.productId)" class="cinema-card-price">
                {{ money(state.products.find(p => p.id === f.productId).price) }}
              </span>
            </div>
          </button>
        </div>
      </div>
    </section>

    <!-- Chapter 3 -->
    <section
      v-for="chapter in resolvedChapters.slice(2)"
      :key="chapter.code"
      class="gallery-section story-chapter"
      :aria-label="chapter.title"
    >
      <div class="chapter-head" v-reveal>
        <span class="chapter-index" aria-hidden="true">{{ chapter.code.slice(-2) }}</span>
        <div class="chapter-copy">
          <span class="eyebrow">{{ chapter.code }}</span>
          <h2>{{ chapter.title }}</h2>
          <p class="chapter-story">{{ chapter.story }}</p>
        </div>
        <button class="link chapter-more" @click="navigate('catalog')">
          浏览全部商品 <ArrowUpRight :size="15" />
        </button>
      </div>

      <div class="boutiq-grid">
        <article v-for="(p, i) in chapter.items" :key="p.id" class="product-tile" v-reveal="i">
          <button class="tile-media" @mousemove="onTileMove" @mouseleave="onTileLeave" @click="show(p)" :aria-label="'查看' + p.title">
            <Photo :item="p" />
            <span v-if="p.active && p.stock && customProducts.includes(p.id)" class="printable">可定制</span>
            <span v-if="!p.active || !p.stock" class="sold-tag">{{
              p.active ? '暂时售罄' : '已下架'
            }}</span>
          </button>

          <button
            class="tile-like"
            :title="liked(p) ? '取消收藏' : '收藏商品'"
            :aria-label="liked(p) ? '取消收藏' + p.title : '收藏' + p.title"
            :aria-pressed="liked(p)"
            :disabled="busy"
            @click.stop="onHeart(p, $event)"
          >
            <Heart :size="15" :fill="liked(p) ? 'currentColor' : 'none'" />
            <span class="tile-action-label">{{ liked(p) ? '已收藏' : '收藏' }}</span>
          </button>

          <div class="tile-meta">
            <div class="tile-info-col">
              <button class="tile-title" @click="show(p)">{{ p.title }}</button>
              <span class="tile-price">{{ money(p.price) }}</span>
            </div>
            <button
              class="tile-add"
              :title="p.stock && p.active ? '加入购物袋' : '暂不可购'"
              :disabled="!p.stock || !p.active || busy"
              :aria-label="'将' + p.title + '加入购物袋'"
              @click.stop="onAdd(p, $event)"
            >
              <Plus :size="14" />
              <span class="tile-action-label">加购</span>
            </button>
          </div>
        </article>
      </div>
    </section>

    <!-- Editorial Prologue -->
    <section class="editorial-split" aria-label="东秦校园故事">
      <div class="editorial-media" v-reveal>
        <img src="/campus.png" alt="东北大学秦皇岛分校钟楼与海岸" />
      </div>
      <div class="editorial-copy" v-reveal="1">
        <span class="eyebrow">NEUQ IMPRESSION · 校园故事</span>
        <h2 class="editorial-heading">从红砖钟楼到渤海湾畔。</h2>
        <p class="editorial-lead">
          清晨教学楼前的帆布袋、课间吹过海风的随行杯、换季时的学院卫衣与书包上的小海鸥——每一件器物，都是校园四季的注脚。
        </p>
        <div class="line wrapline" style="gap: 12px; margin-top: 4px">
          <button class="primary" @click="navigate('catalog')">浏览全部文创</button>
          <button class="ghost-btn" @click="navigate('catalog', '', '服饰箱包')">探索学院穿搭</button>
        </div>
      </div>
    </section>

    <!-- Value Props 2x2 Grid -->
    <section class="value-props" aria-label="商城保障">
      <div v-for="(item, i) in valueProps" :key="item.title" class="prop-card" v-reveal="i">
        <span class="prop-index" aria-hidden="true">0{{ i + 1 }}</span>
        <component :is="item.icon" :size="24" />
        <h3>{{ item.title }}</h3>
        <p>{{ item.desc }}</p>
      </div>
    </section>

  </template>

  <!-- CATALOG & FAVORITES: Filter Counts & Clear All -->
  <template v-else>
    <div class="shop-header">
      <div>
        <span class="eyebrow">{{ page === 'favorites' ? 'SAVED ITEMS' : 'PRODUCTS' }}</span>
        <div class="shop-title-row">
          <h1>{{ query ? '搜索结果' : labels[page] }}</h1>
          <span class="result-count" :key="list.length">共 {{ list.length }} 款</span>
        </div>
      </div>

      <div class="shop-controls" @click.stop>
        <div class="popover-wrap">
          <button
            class="control-trigger"
            :aria-expanded="openPopover === 'filter'"
            @click="openPopover = openPopover === 'filter' ? '' : 'filter'"
          >
            <SlidersHorizontal :size="15" />
            <span>筛选：</span>
            <strong>{{ filter }} ({{ categoryCounts[filter] ?? list.length }})</strong>
          </button>
          <Transition name="drop"><div v-if="openPopover === 'filter'" class="popover-menu">
            <div class="popover-grid">
              <button
                v-for="cat in ['全部', ...categories]"
                :key="cat"
                class="popover-item"
                :class="{ active: filter === cat }"
                @click="chooseCategory(cat)"
              >
                <span>{{ cat }}</span>
                <span class="popover-count">{{ categoryCounts[cat] ?? 0 }}</span>
              </button>
            </div>
          </div></Transition>
        </div>

        <div class="popover-wrap">
          <button
            class="control-trigger"
            :aria-expanded="openPopover === 'sort'"
            @click="openPopover = openPopover === 'sort' ? '' : 'sort'"
          >
            <span>排序：</span>
            <strong>{{ sort }}</strong>
            <ChevronDown :size="15" />
          </button>
          <Transition name="drop"><div v-if="openPopover === 'sort'" class="popover-menu">
            <div class="popover-list">
              <button
                v-for="s in sorts"
                :key="s"
                class="popover-item"
                :class="{ active: sort === s }"
                @click="chooseSort(s)"
              >
                {{ s }}
              </button>
            </div>
          </div></Transition>
        </div>

        <button v-if="hasActiveFilters" class="clear-filters-btn" @click="resetAllFilters">
          <X :size="14" />清除筛选
        </button>
      </div>
    </div>

    <!-- Active Filter Chips Bar -->
    <div v-if="hasActiveFilters" class="active-filter-bar">
      <span class="filter-summary">当前已筛选（显示 {{ list.length }} 款）：</span>
      <button v-if="query" class="filter-chip" @click="navigate(page, '', filter)">
        <span>关键词：{{ query }}</span>
        <X :size="13" />
      </button>
      <button v-if="filter !== '全部'" class="filter-chip" @click="filter = '全部'">
        <span>分类：{{ filter }} ({{ categoryCounts[filter] ?? 0 }})</span>
        <X :size="13" />
      </button>
      <button v-if="sort !== '推荐排序'" class="filter-chip" @click="sort = '推荐排序'">
        <span>排序：{{ sort }}</span>
        <X :size="13" />
      </button>
      <button class="link right" @click="resetAllFilters">重置全部条件</button>
    </div>

    <section class="gallery-section">
      <TransitionGroup name="pop" tag="div" class="boutiq-grid">
        <article v-for="p in list" :key="p.id" class="product-tile">
          <button class="tile-media" @mousemove="onTileMove" @mouseleave="onTileLeave" @click="show(p)" :aria-label="'查看' + p.title">
            <Photo :item="p" />
            <span v-if="p.active && p.stock && customProducts.includes(p.id)" class="printable">可定制</span>
            <span v-if="!p.active || !p.stock" class="sold-tag">{{
              p.active ? '暂时售罄' : '已下架'
            }}</span>
          </button>

          <button
            class="tile-like"
            :title="liked(p) ? '取消收藏' : '收藏商品'"
            :aria-label="liked(p) ? '取消收藏' + p.title : '收藏' + p.title"
            :aria-pressed="liked(p)"
            :disabled="busy"
            @click.stop="onHeart(p, $event)"
          >
            <Heart :size="15" :fill="liked(p) ? 'currentColor' : 'none'" />
            <span class="tile-action-label">{{ liked(p) ? '已收藏' : '收藏' }}</span>
          </button>

          <div class="tile-meta">
            <div class="tile-info-col">
              <button class="tile-title" @click="show(p)">{{ p.title }}</button>
              <span class="tile-price">{{ money(p.price) }}</span>
            </div>
            <button
              class="tile-add"
              :title="p.stock && p.active ? '加入购物袋' : '暂不可购'"
              :disabled="!p.stock || !p.active || busy"
              :aria-label="'将' + p.title + '加入购物袋'"
              @click.stop="onAdd(p, $event)"
            >
              <Plus :size="14" />
              <span class="tile-action-label">加购</span>
            </button>
          </div>
        </article>
      </TransitionGroup>

      <div v-if="!list.length" class="empty">
        <SearchX />
        <p>{{ page === 'favorites' ? '这里还没有收藏的商品' : '没有找到匹配的文创商品' }}</p>
        <div class="line">
          <button v-if="hasActiveFilters" class="secondary" @click="resetAllFilters">
            清除当前筛选
          </button>
          <button class="primary" @click="navigate('catalog')">
            浏览全部商品 <ArrowUpRight :size="16" />
          </button>
        </div>
      </div>
    </section>
  </template>
</template>
