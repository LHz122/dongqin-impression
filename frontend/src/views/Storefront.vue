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
import { films } from '../data/films.js'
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
  busy
} from '../stores/shop.js'
import { categories } from '#shared'

const InteractiveCover = defineAsyncComponent(() => import('../components/banner/InteractiveCover.vue'))

const openPopover = ref('')
const activeFilmId = ref(films[0].id)
const cinemaMuted = ref(true)
const cinemaVideo = ref()

const activeFilm = computed(() => films.find(f => f.id === activeFilmId.value) || films[0])
const activeFilmProduct = computed(() =>
  state.products.find(p => p.id === activeFilm.value.productId)
)

function selectCinemaFilm(id) {
  activeFilmId.value = id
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
    ids: [1, 3, 15, 16]
  },
  {
    code: 'CHAPTER 02',
    title: '课间听海风',
    story: '下课穿过林荫道去海边散步，一杯温热随行保温杯或清透冷饮玻璃杯，把渤海湾的浪声留在手边。',
    category: '生活日用',
    ids: [7, 12, 2, 14]
  },
  {
    code: 'CHAPTER 03',
    title: '把东秦留在身旁',
    story: '换季时的学院卫衣与浪花短袖，书包上晃动的小海鸥挂件，把红砖钟楼的四季穿成日常记忆。',
    category: '服饰箱包',
    ids: [5, 10, 11, 4]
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
    desc: '服务端统一核价并原子扣减库存，30 分钟未付款订单自动释放库存。'
  },
  {
    icon: Sparkles,
    title: '限定山海设计',
    desc: '18 款原创校园概念文创，将红砖钟楼、海鸥与浪花装入日常器物。'
  },
  {
    icon: RotateCcw,
    title: '无忧模拟退改',
    desc: '待付款与待备货订单支持随时取消，已付款订单自动模拟退款并回补库存。'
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
onUnmounted(() => window.removeEventListener('click', closePopovers))
</script>

<template>
  <!-- HOME: Campus Story + Boutiq Editorial Flow -->
  <template v-if="page === 'home'">
    <div class="coast-reserve"><InteractiveCover /></div>

    <!-- Editorial Prologue -->
    <section class="editorial-split" aria-label="东秦校园故事">
      <div class="editorial-media">
        <img src="/campus.png" alt="东北大学秦皇岛分校钟楼与海岸" />
      </div>
      <div class="editorial-copy">
        <span class="eyebrow">DONGQIN IMPRESSION · 校园故事</span>
        <h2 class="editorial-heading">从红砖钟楼到渤海湾畔，把东秦的一天装进日常。</h2>
        <p class="editorial-lead">
          清晨教学楼前的帆布袋、课间吹过海风的随行杯、换季时的学院卫衣与书包上的小海鸥——每一件器物，都是校园四季的注脚。
        </p>
        <div class="line wrapline" style="gap: 12px; margin-top: 4px">
          <button class="primary" @click="navigate('catalog')">浏览全部 18 款文创</button>
          <button class="ghost-btn" @click="navigate('catalog', '', '服饰箱包')">探索学院穿搭</button>
        </div>
      </div>
    </section>

    <!-- Chapter 1 -->
    <section
      v-for="chapter in resolvedChapters.slice(0, 1)"
      :key="chapter.code"
      class="gallery-section story-chapter"
      :aria-label="chapter.title"
    >
      <div class="chapter-head">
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
        <article v-for="p in chapter.items" :key="p.id" class="product-tile">
          <button class="tile-media" @click="show(p)" :aria-label="'查看' + p.title">
            <Photo :item="p" />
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
            @click.stop="heart(p)"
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
              @click.stop="add(p, 1, false)"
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
      <div class="chapter-head">
        <div class="chapter-copy">
          <span class="eyebrow">DONGQIN FILMS · 三维产品影像</span>
          <h2>影像橱窗 · 近看每一处设计细节</h2>
          <p class="chapter-story">
            4 支原创三维商品宣传短片，涵盖保温杯、烫金笔记本、磨砂玻璃杯与山海帆布袋，支持开声欣赏与一键选购同款。
          </p>
        </div>
      </div>

      <div class="cinema-layout">
        <div class="cinema-stage">
          <video
            ref="cinemaVideo"
            :key="activeFilm.id"
            class="cinema-video"
            :src="activeFilm.src"
            :poster="activeFilm.poster"
            :muted="cinemaMuted"
            autoplay
            loop
            playsinline
            controls
            :aria-label="activeFilm.title + '官方三维宣传片'"
          />
          <div class="cinema-stage-bar">
            <div class="cinema-stage-info">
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
                  @click="add(activeFilmProduct, 1, false)"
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

    <!-- Chapter 2 -->
    <section
      v-for="chapter in resolvedChapters.slice(1, 2)"
      :key="chapter.code"
      class="gallery-section story-chapter"
      :aria-label="chapter.title"
    >
      <div class="chapter-head">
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
        <article v-for="p in chapter.items" :key="p.id" class="product-tile">
          <button class="tile-media" @click="show(p)" :aria-label="'查看' + p.title">
            <Photo :item="p" />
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
            @click.stop="heart(p)"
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
              @click.stop="add(p, 1, false)"
            >
              <Plus :size="14" />
              <span class="tile-action-label">加购</span>
            </button>
          </div>
        </article>
      </div>
    </section>

    <!-- Value Props 2x2 Grid -->
    <section class="value-props" aria-label="商城保障">
      <div v-for="item in valueProps" :key="item.title" class="prop-card">
        <component :is="item.icon" :size="24" />
        <h3>{{ item.title }}</h3>
        <p>{{ item.desc }}</p>
      </div>
    </section>

    <!-- Chapter 3 -->
    <section
      v-for="chapter in resolvedChapters.slice(2)"
      :key="chapter.code"
      class="gallery-section story-chapter"
      :aria-label="chapter.title"
    >
      <div class="chapter-head">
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
        <article v-for="p in chapter.items" :key="p.id" class="product-tile">
          <button class="tile-media" @click="show(p)" :aria-label="'查看' + p.title">
            <Photo :item="p" />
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
            @click.stop="heart(p)"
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
              @click.stop="add(p, 1, false)"
            >
              <Plus :size="14" />
              <span class="tile-action-label">加购</span>
            </button>
          </div>
        </article>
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
          <span class="result-count">共 {{ list.length }} 款</span>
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
          <div v-if="openPopover === 'filter'" class="popover-menu">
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
          </div>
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
          <div v-if="openPopover === 'sort'" class="popover-menu">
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
          </div>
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
          <button class="tile-media" @click="show(p)" :aria-label="'查看' + p.title">
            <Photo :item="p" />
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
            @click.stop="heart(p)"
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
              @click.stop="add(p, 1, false)"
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
