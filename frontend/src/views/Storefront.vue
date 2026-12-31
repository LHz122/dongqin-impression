<script setup>
import { computed,defineAsyncComponent } from 'vue'
import { ArrowUpRight, Heart, ShoppingCart, ChevronRight, Waves, LayoutGrid, Shirt, Coffee, NotebookPen, Gift, SearchX } from 'lucide-vue-next'
import HomeBanner from '../components/banner/HomeBanner.vue'
import { classic,state,page,labels,query,filter,sort,navigate,money,show,liked,heart,add } from '../stores/shop.js'
import { categories } from '#shared'
const InteractiveCover=defineAsyncComponent(()=>import('../components/banner/InteractiveCover.vue'))
const icons=[LayoutGrid,Shirt,Coffee,NotebookPen,Gift]
const list=computed(()=>{
  let items=state.products.filter(p=> (page.value==='favorites'?liked(p):p.active)
    && (filter.value==='全部'||p.category===filter.value)
    && (p.title+p.category+p.description).toLowerCase().includes(query.value.toLowerCase()))
  if(sort.value==='价格从低到高') items.sort((a,b)=>a.price-b.price)
  if(sort.value==='价格从高到低') items.sort((a,b)=>b.price-a.price)
  if(sort.value==='最新上架') items.reverse()
  if(page.value==='home' && filter.value==='全部'){
    const featured=[1,2,3,4,11,12,10,13,14,15,16,17]
    const rank=p=>featured.includes(p.id)?featured.indexOf(p.id):featured.length
    return items.sort((a,b)=>rank(a)-rank(b)).slice(0,12)
  }
  return items
})
</script>
<template>
  <template v-if="page==='home'">
    <HomeBanner v-if="classic"/>
    <div v-else class="coast-reserve"><InteractiveCover/></div>
  </template>
  <section class="shelf">
  <div class="section-head">
    <h2>{{page==='home'?(classic?'精选文创':'校园好物'):query?'搜索结果':labels[page]}}<Waves v-if="classic && page==='home'"/></h2>
    <div class="tabs filters">
      <button v-for="(category,i) in ['全部',...categories]" :class="{chosen:filter===category}" @click="filter=category">
        <component :is="icons[i]" :size="16"/>{{category}}
      </button>
    </div>
    <button v-if="page==='home'" class="all right" @click="navigate('catalog','',filter)">查看全部<ChevronRight :size="16"/></button>
    <select v-else class="right" v-model="sort" aria-label="商品排序"><option v-for="s in ['推荐排序','最新上架','价格从低到高','价格从高到低']">{{s}}</option></select>
  </div>
  <p v-if="query" class="notice">“{{query}}” 相关商品共 {{list.length}} 款 <button @click="navigate('catalog')">清除搜索</button></p>
  <TransitionGroup name="pop" tag="div" class="grid">
    <article v-for="p in list" :key="p.id" class="card">
      <button class="visual" @click="show(p)" :aria-label="'查看'+p.title">
        <Photo :item="p"/><span v-if="!p.active||!p.stock" class="sold">{{p.active?'暂时售罄':'已下架'}}</span>
      </button>
      <button class="circle like" :aria-label="liked(p)?'取消收藏':'收藏'" :aria-pressed="liked(p)" @click="heart(p)">
        <Heart :size="19" :fill="liked(p)?'currentColor':'none'"/>
      </button>
      <div class="card-info">
        <button class="name" @click="show(p)">{{p.title}}</button>
        <div class="line"><strong class="price">{{money(p.price)}}</strong>
        <button class="circle buy right" @click="add(p)" :disabled="!p.stock||!p.active" aria-label="加入购物车"><ShoppingCart :size="18"/></button></div>
      </div>
    </article>
  </TransitionGroup>
  <div v-if="!list.length" class="empty"><SearchX/>{{page==='favorites'?'这里还没有收藏的商品':'没有找到匹配的文创商品'}}
    <button class="primary" @click="navigate('catalog')">浏览全部商品<ArrowUpRight/></button>
  </div>
  </section>
</template>
