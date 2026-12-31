<script setup>
import { onMounted,ref,watch } from 'vue'
import { Search, ShoppingCart, UserRound, ChevronDown, X, Settings, LogOut } from 'lucide-vue-next'
import { classic,page,labels,query,count,state,toast,modal,login,refresh,navigate,route,isAdmin,mutate,reloadKey } from './stores/shop.js'
import Storefront from './views/Storefront.vue'
import Checkout from './components/Checkout.vue'
import Account from './components/Account.vue'
import Orders from './views/Orders.vue'
import Inventory from './views/Inventory.vue'
const ready=ref(false),term=ref(''),manageTab=ref('订单管理'),menu=ref(false),dialog=ref()
watch(query,q=>term.value=q)
watch(reloadKey,()=>{term.value=query.value; menu.value=false; manageTab.value='订单管理'})
watch(modal,v=>{
  if(v) {dialog.value.showModal(); dialog.value.scrollTop=0}
  else dialog.value.close()
  document.body.style.overflow=v?'hidden':''
  menu.value=false
},{flush:'post'})
onMounted(async()=>{
  await refresh()
  ready.value=true
  route()
  window.addEventListener('popstate',route)
})
function logout(){
  mutate('auth',{action:'logout'},()=>navigate('home'))
}
</script>
<template>
  <header @click="menu=false">
    <div class="wrap bar">
      <a class="brand" href="#/home" @click.prevent="navigate('home')">
        <img src="/neu.png" alt="东北大学校徽"><div>东秦印象<small>DONGQIN IMPRESSION</small></div>
      </a>
      <nav>
        <template v-for="(label,key) in labels" :key="key">
          <a v-if="key!=='manage'||isAdmin" :class="{active:page===key}" :href="'#/'+key" @click.prevent="navigate(key)">{{label}}</a>
        </template>
      </nav>
      <form class="search" @submit.prevent="navigate('catalog',term.trim())">
        <button aria-label="搜索"><Search :size="18"/></button>
        <input type="search" v-model="term" aria-label="搜索文创商品" placeholder="搜索文创商品" maxlength="50">
      </form>
      <button class="basket" aria-label="购物车" @click="modal='cart'"><ShoppingCart/><b v-if="count">{{count}}</b></button>
      <div class="account">
        <button class="line" :aria-label="state.user.name||'登录'" @click.stop="state.user.name?menu=!menu:login()"><UserRound :size="21"/><span>{{state.user.name||'登录'}}</span><ChevronDown v-if="state.user.name" :size="14"/></button>
        <div v-if="menu" class="dropdown">
          <button v-if="isAdmin" @click="navigate('manage')"><Settings/>管理后台</button>
          <button @click="logout"><LogOut/>退出登录</button>
        </div>
      </div>
    </div>
  </header>
  <main class="wrap" :class="{'store-home':page==='home'}" @click="menu=false" v-if="ready">
    <Storefront v-if="!['orders','manage'].includes(page)"/>
    <template v-else>
      <div class="section-head"><h2>{{labels[page]}}</h2>
        <div v-if="page==='manage'" class="tabs">
          <button v-for="t in ['订单管理','商品管理']" :class="{chosen:manageTab===t}" @click="manageTab=t">{{t}}</button>
        </div>
      </div>
      <Inventory v-if="page==='manage' && manageTab==='商品管理'"/>
      <Orders v-else :key="reloadKey" :manage="page==='manage'"/>
    </template>
  </main>
  <footer class="wrap"><span>东秦印象 &nbsp; / &nbsp; 东北大学秦皇岛分校</span><a :href="classic?'/#/home':'/?classic=1#/home'">{{classic?'体验动态首页':'切换经典版'}}</a><span>课程设计演示 · 商品与支付均为模拟</span></footer>
  <dialog ref="dialog" :class="modal" @cancel.prevent="modal=''" @click.self="modal=''">
    <div class="inside">
      <button class="close circle" aria-label="关闭" @click="modal=''"><X :size="20"/></button>
      <Account v-if="modal==='auth'"/>
      <Checkout v-if="['cart','product','checkout','payment'].includes(modal)" :key="modal"/>
      <div id="portal"></div>
    </div>
  </dialog>
  <Teleport :to="modal?'dialog':'body'" :key="modal"><div v-if="toast" class="toast" role="status">{{toast}}</div></Teleport>
</template>
