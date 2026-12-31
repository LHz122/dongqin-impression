<script>
import { ref } from 'vue'
const lines=ref([]),fromCart=ref(false)
</script>
<script setup>
import { computed } from 'vue'
import { MapPin, Trash2, ShoppingBag, Heart, CreditCard, ShoppingCart } from 'lucide-vue-next'
import { state,cart,modal,login,mutate,money,total,count,quantity,current as p,add,liked,heart,busy,navigate } from '../stores/shop.js'
import { pickup } from '#shared'
import { pending,pay,confirmPayment } from '../stores/payment.js'
import Step from './Step.vue'
const contact=ref(''),phone=ref(''),note=ref('')
const token=crypto.randomUUID()
const available=i=>i.active && i.qty<=i.stock
const selected=ref(cart.value.filter(available).map(i=>i.id))
const chosen=computed(()=>cart.value.filter(i=>selected.value.includes(i.id)&&available(i)))
function checkout(useCart){
  const ids=chosen.value.map(i=>i.id)
  const go=()=>{
    fromCart.value=useCart
    lines.value=useCart?cart.value.filter(i=>ids.includes(i.id)&&available(i)):[{...p.value,qty:quantity.value}]
    if(!lines.value.length) return modal.value='cart'
    modal.value='checkout'
  }
  if(state.user.name) go()
  else login(go)
}
function order(){
  const items=lines.value.map(({id,qty,price})=>({id,qty,price}))
  mutate('orders',{token,items,fromCart:fromCart.value,contact:contact.value,phone:phone.value,note:note.value},o=>{
    navigate('orders')
    pay(o)
  })
}
function demo(){
  contact.value='东秦同学'
  phone.value='13800000000'
}
</script>
<template>
  <div class="detail" v-if="modal==='product'">
    <Photo :item="p"/>
    <div class="stack">
      <div class="line"><small>{{p.category}}</small><button class="line link" @click="heart(p)"><Heart :size="17" :fill="liked(p)?'currentColor':'none'"/>{{liked(p)?'已收藏':'收藏'}}</button></div>
      <h2>{{p.title}}</h2>
      <strong class="price">{{money(p.price)}}</strong>
      <p>{{p.description}}</p>
      <div class="line"><Step :qty="quantity" :stock="p.stock" @change="quantity=$event"/><small>库存 {{p.stock}} 件</small></div>
      <div class="actions" v-if="p.stock && p.active">
        <button class="secondary" @click="add(p,quantity)"><ShoppingCart :size="17"/>加入购物车</button>
        <button class="primary" @click="checkout(false)">立即购买</button>
      </div>
      <button disabled class="primary" v-else>{{p.active?'暂时售罄':'已下架'}}</button>
    </div>
  </div>
  <div v-if="modal==='cart'" class="stack">
    <h2>购物车 <small>{{count}} 件</small></h2>
    <template v-if="cart.length">
      <div class="entry line" v-for="i in cart" :key="i.id">
        <input :aria-label="'选择'+i.title" type="checkbox" :value="i.id" v-model="selected" :disabled="!available(i)">
        <Photo :item="i"/>
        <div class="grow"><b>{{i.title}}</b>
          <div class="line"><span class="price">{{money(i.price)}}</span>
          <Step :qty="i.qty" :stock="i.active?i.stock:0" @change="mutate('cart',{id:i.id,qty:$event})"/></div>
          <small v-if="!available(i)">{{!i.active?'已下架':'仅剩 '+i.stock+' 件，请调整数量'}}</small>
        </div>
        <button aria-label="移除" @click="mutate('cart',{id:i.id,qty:0})"><Trash2 :size="17"/></button>
      </div>
      <div class="line summary">合计 <strong class="price">{{money(total(chosen))}}</strong>
        <button class="primary right" :disabled="!chosen.length||busy" @click="checkout(true)">去结算</button>
      </div>
    </template>
    <div class="empty" v-else><ShoppingBag/>购物车还是空的<button class="primary" @click="navigate('catalog')">去逛逛</button></div>
  </div>
  <form v-if="modal==='checkout'" class="stack" @submit.prevent="order">
    <h2>确认订单</h2>
    <div class="notice line"><MapPin :size="19"/>{{pickup}}</div>
    <div>
      <div class="entry line" v-for="i in lines" :key="i.id"><Photo :item="i"/>{{i.title}} × {{i.qty}}<b class="right">{{money(i.price*i.qty)}}</b></div>
    </div>
    <div class="line"><b>取货信息</b><button type="button" class="right link" @click="demo">填入演示信息</button></div>
    <div class="actions"><label>取货人<input required v-model.trim="contact" maxlength="20" placeholder="姓名或昵称"></label>
      <label>联系电话<input type="tel" required v-model.trim="phone" pattern="1[3-9][0-9]{9}" maxlength="11" placeholder="11 位手机号"></label></div>
    <label>订单备注<input v-model.trim="note" maxlength="120" placeholder="选填"></label>
    <div class="line">应付 <strong class="price">{{money(total(lines))}}</strong>
      <button class="primary right" :disabled="busy">提交订单</button>
    </div>
  </form>
  <div v-if="modal==='payment'" class="stack">
    <h2>订单支付</h2><small>{{pending.id}}</small>
    <strong class="price">{{money(pending.total)}}</strong>
    <p>本次为模拟支付，不会扣款。订单提交 30 分钟后未付款将自动取消。</p>
    <button class="primary" :disabled="busy" @click="confirmPayment"><CreditCard/>确认模拟支付</button>
    <button @click="modal=''">稍后支付</button>
  </div>
</template>
