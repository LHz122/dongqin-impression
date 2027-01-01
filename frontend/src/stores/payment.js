import { ref } from 'vue'
import { modal, mutate, navigate, notify } from './shop.js'
export const pending=ref({})
export function pay(order){
  pending.value=order
  modal.value='payment'
}
export function confirmPayment(){
  mutate('orders/'+pending.value.id,{action:'pay'},()=>{
    navigate('orders')
    notify('模拟支付成功，等待商家备货',{type:'success'})
  },{errorPrefix:'模拟支付失败'})
}
