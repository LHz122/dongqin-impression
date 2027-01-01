<script setup>
import { computed, ref, watch, onMounted, onUnmounted } from 'vue'
import {
  ArrowLeft,
  Heart,
  Plus,
  ZoomIn,
  ZoomOut,
  X,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  Sparkles,
  Type,
  MapPin,
  Package,
  Play
} from 'lucide-vue-next'
import { filmForProduct } from '../data/films.js'
import {
  state,
  current as p,
  quantity,
  money,
  liked,
  heart,
  add,
  show,
  navigate,
  startCheckout,
  busy,
  designRequest
} from '../stores/shop.js'
import { pickup, customProducts, designLabel } from '#shared'
import Step from '../components/Step.vue'
import DesignStudio from '../components/DesignStudio.vue'
import DesignPreview from '../components/DesignPreview.vue'

const activeSlide = ref(0)
const lightboxOpen = ref(false)
const zoomed = ref(false)
const canPrint=computed(()=>p.value?.active && p.value.stock>0 && customProducts.includes(p.value.id))
const custom=ref(designRequest.value?.custom || null)
const editing=ref(Boolean(designRequest.value?.open && canPrint.value))
const product=computed(()=>({...p.value,custom:custom.value}))
function saveDesign(d){
  custom.value=d
  activeSlide.value=0
  editing.value=false
  window.scrollTo({top:0,behavior:'instant'})
}

watch(
  () => p.value?.id,
  () => {
    activeSlide.value = 0
    lightboxOpen.value = false
    zoomed.value = false
  }
)

const coastalIds = new Set([2, 7, 10, 11, 12, 16, 17])

const gallerySlides = computed(() => {
  if (!p.value) return []
  const isCoastal = coastalIds.has(p.value.id)
  const slides = [
    { key: 'main', kind: custom.value?'preview':'product', label: custom.value?'定制预览':'商品主图' },
    { key: 'detail', kind: 'closeup', label: '材质与工艺细节' },
    {
      key: 'scene',
      kind: 'scene',
      src: isCoastal ? '/tide.png' : '/campus.png',
      label: isCoastal ? '海岸系列场景' : '东秦钟楼校园灵感'
    }
  ]
  const film = filmForProduct(p.value.id)
  if (film) {
    slides.push({
      key: 'film',
      kind: 'video',
      src: film.src,
      poster: film.poster,
      label: '3D 宣传片'
    })
  }
  return slides
})

const currentSlide = computed(() => gallerySlides.value[activeSlide.value] || gallerySlides.value[0])

const specMeta = computed(() => {
  if (!p.value) return null
  const text = p.value.title + ' ' + p.value.description
  const hasNeuq = text.includes('NEUQ')
  const hasTower = text.includes('钟楼')
  const hasSea = text.includes('海') || text.includes('浪')
  const fontSpec = hasNeuq
    ? 'NEUQ 学院粗衬线字标 + 东秦印象中文标识'
    : hasTower
      ? '钟楼线描插画 + 东秦印象无衬线/书法印记'
      : '山海手绘插画 + 东秦印象定制排版'
  const storyTag = hasSea && hasTower
    ? '山海钟楼联名篇章'
    : hasSea
      ? '课间听海风 · 渤海湾海岸系列'
      : '清晨去上课 · 红砖钟楼校园系列'
  return { fontSpec, storyTag }
})

const stockState = computed(() => {
  if (!p.value || !p.value.active) return { label: '已下架', tone: 'out' }
  if (p.value.stock <= 0) return { label: '暂时售罄', tone: 'out' }
  if (p.value.stock <= 15) return { label: `库存紧张 · 仅剩 ${p.value.stock} 件`, tone: 'low' }
  return { label: `现货充足 · 库存 ${p.value.stock} 件`, tone: 'ok' }
})

const related = computed(() => {
  if (!p.value) return []
  const sameCat = state.products.filter(
    item => item.active && item.id !== p.value.id && item.category === p.value.category
  )
  const others = state.products.filter(
    item => item.active && item.id !== p.value.id && item.category !== p.value.category
  )
  return [...sameCat, ...others].slice(0, 4)
})

function stepSlide(delta) {
  const len = gallerySlides.value.length
  if (!len) return
  activeSlide.value = (activeSlide.value + delta + len) % len
  zoomed.value = false
}

function openLightbox() {
  if (['video','preview'].includes(currentSlide.value?.kind)) return
  zoomed.value = false
  lightboxOpen.value = true
}

function closeLightbox() {
  lightboxOpen.value = false
  zoomed.value = false
}

function onKey(e) {
  if (!lightboxOpen.value) return
  if (e.key === 'Escape') closeLightbox()
  if (e.key === 'ArrowLeft') stepSlide(-1)
  if (e.key === 'ArrowRight') stepSlide(1)
}

onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))

function buyNow() {
  if (!p.value) return
  startCheckout([{ ...product.value, qty: quantity.value }], false)
}
</script>

<template>
  <template v-if="p">
    <!-- Above-the-fold Split: Multi-Image Gallery + High-Clarity Purchase Panel -->
    <section class="pdp-split">
      <div class="pdp-gallery-col">
        <div
          class="pdp-gallery"
          :class="{ 'is-video': currentSlide.kind === 'video' }"
          @click="openLightbox"
          :aria-label="p.title"
        >
          <div class="pdp-stage" :class="'stage-' + currentSlide.kind">
            <DesignPreview v-if="currentSlide.kind==='preview'" :item="p" :design="custom"/>
            <video
              v-else-if="currentSlide.kind === 'video'"
              :key="currentSlide.src"
              :src="currentSlide.src"
              :poster="currentSlide.poster"
              class="pdp-video-player"
              autoplay
              loop
              muted
              playsinline
              controls
              @click.stop
            />
            <img
              v-else-if="currentSlide.kind === 'scene'"
              :src="currentSlide.src"
              :alt="currentSlide.label"
              class="pdp-scene-img"
            />
            <Photo v-else :item="p" />
          </div>

          <span v-if="!p.active || !p.stock" class="sold-tag">{{
            p.active ? '暂时售罄' : '已下架'
          }}</span>

          <span v-if="!['video','preview'].includes(currentSlide.kind)" class="pdp-slide-caption">{{
            currentSlide.label
          }}</span>

          <button
            v-if="!['video','preview'].includes(currentSlide.kind)"
            type="button"
            class="pdp-zoom-trigger"
            aria-label="放大查看大图"
            @click.stop="openLightbox"
          >
            <ZoomIn :size="15" />
            <span>点击放大</span>
          </button>

          <button
            v-if="currentSlide.kind !== 'video'"
            type="button"
            class="pdp-nav-arrow prev"
            aria-label="上一张图"
            @click.stop="stepSlide(-1)"
          >
            <ChevronLeft :size="18" />
          </button>
          <button
            v-if="currentSlide.kind !== 'video'"
            type="button"
            class="pdp-nav-arrow next"
            aria-label="下一张图"
            @click.stop="stepSlide(1)"
          >
            <ChevronRight :size="18" />
          </button>
        </div>

        <!-- Thumbnail Strip -->
        <div
          class="pdp-thumbs"
          :class="{ 'has-four': gallerySlides.length === 4 }"
          role="tablist"
          aria-label="商品多图与宣传片切换"
        >
          <button
            v-for="(slide, idx) in gallerySlides"
            :key="slide.key"
            type="button"
            role="tab"
            class="pdp-thumb"
            :aria-label="slide.label"
            :class="{ active: activeSlide === idx }"
            :aria-selected="activeSlide === idx"
            @click="activeSlide = idx"
          >
            <div class="pdp-thumb-visual" :class="'thumb-' + slide.kind">
              <template v-if="slide.kind === 'video'">
                <img :src="slide.poster" :alt="slide.label" />
                <span class="pdp-thumb-play"><Play :size="13" fill="currentColor" /></span>
              </template>
              <img v-else-if="slide.kind === 'scene'" :src="slide.src" :alt="slide.label" />
              <Photo v-else :item="p" />
            </div>
            <span class="pdp-thumb-label">{{ slide.label }}</span>
          </button>
        </div>
      </div>

      <!-- Right Purchase Panel -->
      <div class="pdp-buy-panel">
        <div class="pdp-buy-inner">
          <div class="pdp-top-nav">
            <button class="pdp-back" @click="navigate('catalog', '', p.category)">
              <ArrowLeft :size="15" />返回「{{ p.category }}」
            </button>
            <span class="pdp-story-badge">{{ specMeta.storyTag }}</span>
          </div>

          <div class="pdp-header-block">
            <h1>{{ p.title }}</h1>
            <div class="pdp-price-stock-row">
              <strong class="pdp-price-highlight">{{ money(p.price) }}</strong>
              <span class="stock-pill" :class="'stock-' + stockState.tone">
                <span class="stock-dot" aria-hidden="true"></span>
                {{ stockState.label }}
              </span>
            </div>
          </div>

          <div v-if="canPrint" class="pdp-design">
            <button type="button" class="design-launch" @click="editing=true">
              <Sparkles :size="17"/>
              <span>{{custom?'修改定制':'个性化定制'}}<small>{{custom?designLabel(custom):'姓名 · 入学年份 · 字体与印色'}}</small></span>
              <ChevronRight :size="17"/>
            </button>
            <button type="button" class="clear-design" v-if="custom" @click="saveDesign(null)">恢复标准款</button>
          </div>
          <p class="pdp-desc">{{ p.description }}</p>

          <!-- Highlighted Typography / Craft / Pickup Specs -->
          <div class="pdp-spec-card">
            <div class="spec-row">
              <Type :size="16" />
              <div>
                <span class="spec-label">字体与视觉工艺</span>
                <strong class="spec-val">{{ specMeta.fontSpec }}</strong>
              </div>
            </div>
            <div class="spec-row">
              <Package :size="16" />
              <div>
                <span class="spec-label">所属分类与限购</span>
                <strong class="spec-val">{{ p.category }} · 单次限购 1–99 件</strong>
              </div>
            </div>
            <div class="spec-row">
              <MapPin :size="16" />
              <div>
                <span class="spec-label">校内领取方式</span>
                <strong class="spec-val">{{ pickup }}（凭 6 位取货码核销）</strong>
              </div>
            </div>
          </div>

          <!-- Clear Quantity & Action Zone -->
          <div class="pdp-purchase-zone" v-if="p.stock && p.active">
            <div class="pdp-qty-box">
              <div class="pdp-qty-left">
                <span class="qty-title">购买数量</span>
                <small>最多可选 {{ Math.min(p.stock, 99) }} 件</small>
              </div>
              <Step :qty="quantity" :stock="p.stock" @change="quantity = $event" />
              <div class="pdp-qty-subtotal">
                <small>小计</small>
                <strong>{{ money(p.price * quantity) }}</strong>
              </div>
            </div>

            <div class="pdp-btn-group">
              <button class="primary pdp-buy-now" :disabled="busy" @click="buyNow">
                立即购买 · {{ money(p.price * quantity) }}
              </button>
              <div class="pdp-secondary-row">
                <button
                  class="secondary pdp-add-bag"
                  :disabled="busy"
                  @click="add(product, quantity, true)"
                >
                  <ShoppingBag :size="17" />加入购物袋
                </button>
                <button
                  class="ghost-btn pdp-fav-toggle"
                  :aria-label="liked(p) ? '取消收藏' : '收藏商品'"
                  :aria-pressed="liked(p)"
                  :disabled="busy"
                  @click="heart(p)"
                >
                  <Heart :size="17" :fill="liked(p) ? 'currentColor' : 'none'" />
                  <span>{{ liked(p) ? '已收藏' : '收藏' }}</span>
                </button>
              </div>
            </div>
          </div>

          <div class="pdp-purchase-zone" v-else>
            <button class="primary" style="width: 100%" disabled>
              {{ p.active ? '暂时售罄' : '该商品已下架' }}
            </button>
            <button class="ghost-btn" style="width: 100%" :disabled="busy" @click="heart(p)">
              <Heart :size="17" :fill="liked(p) ? 'currentColor' : 'none'" />
              <span>{{ liked(p) ? '已收藏，补货后可快速查看' : '先加入收藏' }}</span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <DesignStudio v-if="editing" :item="p" :initial="custom" @apply="saveDesign" @close="editing=false"/>
    <!-- Lower Editorial Detail Sections -->
    <section class="pdp-details-wrap">
      <div class="pdp-info-row">
        <h2>取货与服务说明</h2>
        <ul class="feature-list">
          <li>自提地点：{{ pickup }}。管理员备货完成后，可在「我的订单」查看 6 位数字取货码。</li>
          <li>购买规则：单款商品单次限购 1–99 件且不超过实时可用库存，下单时由服务端统一核价。</li>
          <li>支付与退款：系统采用课程设计模拟支付，待付款订单保留 30 分钟；待备货前支持一键取消并自动回补库存。</li>
          <li>设计说明：以东秦海军蓝与校园米白为主视觉，结合 NEUQ 学院字标与山海钟楼元素打造。</li>
        </ul>
      </div>

      <div class="pdp-info-row">
        <h2>购前须知</h2>
        <div class="pdp-stats">
          <div class="pdp-stat-box">
            <strong>26 款</strong>
            <span>东秦印象全系列原创概念文创</span>
          </div>
          <div class="pdp-stat-box">
            <strong>30 min</strong>
            <span>待付款订单库存自动保留时长</span>
          </div>
          <div class="pdp-stat-box">
            <strong>6 位</strong>
            <span>自提点核销取货码安全校验</span>
          </div>
          <div class="pdp-stat-box">
            <strong>100%</strong>
            <span>待备货前取消自动模拟退款</span>
          </div>
        </div>
      </div>
    </section>

    <!-- More You'll Love -->
    <section v-if="related.length" class="gallery-section" aria-label="更多推荐">
      <div class="chapter-head">
        <div class="chapter-copy">
          <span class="eyebrow">MORE FROM NEUQ</span>
          <h2>你可能还喜欢</h2>
        </div>
        <button class="link chapter-more" @click="navigate('catalog')">查看全部</button>
      </div>
      <div class="boutiq-grid">
        <article v-for="item in related" :key="item.id" class="product-tile">
          <button class="tile-media" @click="show(item)" :aria-label="'查看' + item.title">
            <Photo :item="item" />
            <span v-if="!item.active || !item.stock" class="sold-tag">{{
              item.active ? '暂时售罄' : '已下架'
            }}</span>
          </button>
          <button
            class="tile-like"
            :title="liked(item) ? '取消收藏' : '收藏商品'"
            :aria-label="liked(item) ? '取消收藏' + item.title : '收藏' + item.title"
            :aria-pressed="liked(item)"
            :disabled="busy"
            @click.stop="heart(item)"
          >
            <Heart :size="15" :fill="liked(item) ? 'currentColor' : 'none'" />
            <span class="tile-action-label">{{ liked(item) ? '已收藏' : '收藏' }}</span>
          </button>
          <div class="tile-meta">
            <div class="tile-info-col">
              <button class="tile-title" @click="show(item)">{{ item.title }}</button>
              <span class="tile-price">{{ money(item.price) }}</span>
            </div>
            <button
              class="tile-add"
              :title="item.stock && item.active ? '加入购物袋' : '暂不可购'"
              :disabled="!item.stock || !item.active || busy"
              :aria-label="'将' + item.title + '加入购物袋'"
              @click.stop="add(item, 1, false)"
            >
              <Plus :size="14" />
              <span class="tile-action-label">加购</span>
            </button>
          </div>
        </article>
      </div>
    </section>

    <!-- Fullscreen Lightbox Zoom Modal -->
    <Teleport to="body">
      <div
        v-if="lightboxOpen"
        class="lightbox-backdrop"
        role="dialog"
        aria-modal="true"
        :aria-label="p.title + ' 大图预览'"
        @click.self="closeLightbox"
      >
        <div class="lightbox-toolbar">
          <span class="lightbox-title">
            <Sparkles :size="15" /> {{ p.title }} · {{ currentSlide.label }}（{{ activeSlide + 1 }}/{{ gallerySlides.length }}）
          </span>
          <div class="line" style="gap: 8px">
            <button type="button" class="lightbox-btn" @click="zoomed = !zoomed">
              <ZoomOut v-if="zoomed" :size="16" />
              <ZoomIn v-else :size="16" />
              <span>{{ zoomed ? '还原 1×' : '放大 1.7×' }}</span>
            </button>
            <button type="button" class="lightbox-btn" aria-label="关闭大图" @click="closeLightbox">
              <X :size="18" />
            </button>
          </div>
        </div>

        <div class="lightbox-canvas" @click="zoomed = !zoomed">
          <div class="lightbox-media" :class="['stage-' + currentSlide.kind, { zoomed }]">
            <DesignPreview v-if="currentSlide.kind==='preview'" :item="p" :design="custom"/>
            <img
              v-else-if="currentSlide.kind === 'scene'"
              :src="currentSlide.src"
              :alt="currentSlide.label"
              class="pdp-scene-img"
            />
            <Photo v-else :item="p" />
          </div>
        </div>

        <button type="button" class="lightbox-arrow prev" aria-label="上一张" @click="stepSlide(-1)">
          <ChevronLeft :size="22" />
        </button>
        <button type="button" class="lightbox-arrow next" aria-label="下一张" @click="stepSlide(1)">
          <ChevronRight :size="22" />
        </button>
      </div>
    </Teleport>
  </template>
</template>
