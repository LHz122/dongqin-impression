import { ref, reactive, computed } from 'vue'
export const classic=new URLSearchParams(location.search).get('classic')==='1'

export const state=reactive({user:{},products:[],cart:[],favorites:[]})
export const money=n=>'¥'+(n/100).toFixed(n%100?2:0)
export const stamp=n=>new Date(n).toLocaleString('zh-CN',{hour12:false})
export const total=items=>items.reduce((s,p)=>s+p.price*p.qty,0)
export const cart=computed(()=>state.cart.map(i=>({...state.products.find(p=>p.id===i.id),qty:i.qty})))
export const count=computed(()=>cart.value.reduce((s,i)=>s+i.qty,0))
export const modal=ref(''),toast=ref(''),busy=ref(false),page=ref('home')
export const query=ref(''),filter=ref('全部'),sort=ref('推荐排序')
export const productId=ref(),quantity=ref(1)
export const current=computed(()=>state.products.find(p=>p.id===productId.value))
export const isAdmin=computed(()=>state.user.role==='admin')
export const labels={home:'首页',catalog:'全部商品',favorites:'我的收藏',orders:'我的订单',manage:'管理后台'}
export const reloadKey=ref(0)
let timeout
export function notify(text) {
  toast.value=text
  clearTimeout(timeout)
  timeout=setTimeout(()=>toast.value='',2600)
}
export async function api(path,body) {
  const res=await fetch('/api/'+path,body===undefined?{}:{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  })
  const data=await res.json()
  if(!res.ok) throw new Error(data.error)
  return data
}
export async function refresh() {
  Object.assign(state,await api('state'))
}
export async function mutate(path,body,done) {
  if(busy.value) return
  busy.value=true
  try {
    const result=await api(path,body)
    await refresh()
    if(done) done(result)
  } catch(e) {
    notify(e.message)
    await refresh()
  } finally { busy.value=false }
}
let resume
export function login(next) {
  resume=next
  modal.value='auth'
}
export function authenticated(){
  modal.value=''
  notify('欢迎，'+state.user.name)
  if(isAdmin.value) navigate('manage')
  else if(resume) resume()
  resume=null
}
export function navigate(dest,search='',category='全部'){
  if(dest==='orders' && !state.user.name) return login(()=>navigate('orders'))
  if(!labels[dest] || (dest==='manage' && !isAdmin.value)) dest='home'
  modal.value=''
  page.value=dest
  query.value=search
  filter.value=category
  sort.value='推荐排序'
  const hash='#/'+dest+(search?'?q='+encodeURIComponent(search):'')
  if(location.hash!==hash) history.pushState(null,'',hash)
  reloadKey.value++
  window.scrollTo(0,0)
}
export function route(){
  const [path,params]=location.hash.slice(2).split('?')
  navigate(path||'home',new URLSearchParams(params).get('q')||'')
}
export function show(p) {
  quantity.value=1
  productId.value=p.id
  modal.value='product'
}
export const liked=p=>state.favorites.includes(p.id)
export function heart(p) {
  const on=!liked(p)
  return mutate('favorite',{id:p.id,on},()=>notify(on?'已加入我的收藏':'已取消收藏'))
}
export function add(p,n=1){
  const qty=(cart.value.find(c=>c.id===p.id)?.qty||0)+n
  return mutate('cart',{id:p.id,qty},()=>{
    modal.value=''
    notify('已加入购物车')
  })
}
