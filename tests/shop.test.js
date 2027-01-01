import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { shop } from '../backend/app.js'
import { database } from '../backend/db/database.js'
import { mkdtempSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const app=shop()
const server=app.listen(0,'127.0.0.1')
const student=client(),admin=client(),other=client()
function client() {
  let cookie=''
  return async function request(path='state',body,status=200) {
    const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{
      headers:{cookie,'Content-Type':'application/json'},
      method:body?'POST':'GET',body:JSON.stringify(body)
    })
    cookie=res.headers.get('set-cookie')?.split(';')[0]||cookie
    const data=await res.json()
    assert.equal(res.status,status,JSON.stringify(data))
    return data
  }
}
const item={id:1,qty:1,price:3900}
const order=changes=>({token:randomUUID(),contact:'东秦同学',phone:'13800000000',items:[item],...changes})
const stock=async (id=1)=>(await student()).products.find(p=>p.id===id).stock
before(async()=>{
  if(!server.listening) await once(server,'listening')
  for(const [user,name] of [[student,'student'],[admin,'admin'],[other,'同学02']]){
    await user()
    await user('auth',{action:user===other?'register':'login',name,password:name+'123'})
  }
})
after(()=>{server.close(); app.locals.close()})

test('游客可收藏和加购，注册后保留，退出后与新游客隔离',async()=>{
  const guest=client()
  await guest()
  await guest('orders',order(),401)
  await guest('favorite',{id:2,on:true})
  await guest('cart',{id:2,qty:2})
  const account={name:'测试用户',password:'123456'}
  await guest('auth',{...account,action:'register'})
  assert.deepEqual((await guest()).favorites,[2])
  assert.deepEqual((await guest()).cart,[{id:2,qty:2}])
  await guest('auth',{action:'logout'})
  assert.equal((await guest()).cart.length,0)
  await guest('auth',{...account,action:'register'},409)
  await guest('auth',{...account,action:'login',password:'abcdef'},401)
  await guest('auth',{...account,action:'login'})
  assert.equal((await guest()).cart[0].qty,2)
})
test('普通用户无法维护商品或读取后台订单',async()=>{
  await student('manage/orders',undefined,403)
  await other('manage/product',{id:1},403)
})
test('购物车边界值，负数、小数、零、最大值、超限和超库存',async()=>{
  for(const qty of [-1,0.5,100]) await student('cart',{id:4,qty},400)
  await student('cart',{id:4,qty:99})
  await student('cart',{id:4,qty:0})
  await student('cart',{id:1,qty:47},400)
  assert.deepEqual((await student()).cart,[])
})
test('无效手机号、空清单、重复行和前端擅改价格均被拒绝',async()=>{
  await student('orders',order({phone:'1380000000'}),400)
  await student('orders',order({items:[]}),400)
  await student('orders',order({items:[item,item]}),400)
  await student('orders',order({items:[{...item,price:1}]}),409)
})
test('第二项库存不足时整单回滚，购物车和库存保持原样',async()=>{
  const n=await stock()
  await student('cart',item)
  await student('orders',order({fromCart:true,items:[item,{id:2,qty:60,price:3500}]}),409)
  assert.equal(await stock(),n)
  assert.deepEqual((await student()).cart,[{id:1,qty:1}])
})
test('购物车结算返回正确总额，重复提交只扣一次，取消只退一次',async()=>{
  const n=await stock()
  await student('cart',item)
  const body=order({fromCart:true})
  const result=await student('orders',body,201)
  assert.equal(result.total,3900)
  assert.deepEqual(await student('orders',body,201),result)
  assert.deepEqual((await student()).cart,[])
  assert.equal(await stock(),n-1)
  const path='orders/'+result.id
  await other(path,{action:'cancel'},403)
  await student(path,{action:'cancel'})
  await student(path,{action:'cancel'},409)
  assert.equal(await stock(),n)
})
test('付款、备货、核销与订单进度，拒绝越权、错误取货码和跳步',async()=>{
  const {id}=await student('orders',order(),201),path='orders/'+id
  await admin(path,{action:'ready'},409)
  await student(path,{action:'pay'})
  await student(path,{action:'ready'},403)
  await admin(path,{action:'ready'})
  const o=(await student('orders')).find(o=>o.id===id)
  assert.match(o.code,/^[0-9]{6}$/)
  assert.equal((await admin('manage/orders')).find(o=>o.id===id).code,undefined)
  assert.ok(!(await other('orders')).some(o=>o.id===id))
  await admin(path,{action:'collect',code:'000000'},400)
  await admin(path,{action:'collect',code:o.code})
  await admin(path,{action:'collect',code:o.code},409)
  const completed=(await student('orders')).find(o=>o.id===id)
  assert.equal(completed.status,'已完成')
  assert.equal(completed.events.length,4)
})
test('待备货订单取消后模拟退款并恢复库存',async()=>{
  const n=await stock()
  const {id}=await student('orders',order(),201)
  await student('orders/'+id,{action:'pay'})
  await student('orders/'+id,{action:'cancel'})
  assert.equal(await stock(),n)
  assert.match((await student('orders')).find(o=>o.id===id).events.at(-1).message,/退款/)
})
test('超过 30 分钟未付款自动关单',async()=>{
  const n=await stock()
  const {id}=await student('orders',order(),201)
  const real=Date.now
  try {
    const later=real()+1800001
    Date.now=()=>later
    app.locals.expire()
  } finally {Date.now=real}
  assert.equal(await stock(),n)
  await student('orders/'+id,{action:'pay'},409)
})
test('两位顾客同时抢购最后一件，仅一个订单成功，不超卖',async()=>{
  const p=(await admin()).products[2]
  await admin('manage/product',{...p,stock:1})
  const result=await Promise.allSettled([student,other].map(c=>c('orders',order({items:[{id:p.id,price:p.price,qty:1}]}),201)))
  assert.equal(result.filter(r=>r.status==='fulfilled').length,1)
  assert.equal(result.find(r=>r.status==='rejected').reason.actual,409)
  assert.equal(await stock(p.id),0)
  await admin('manage/product',p,409)
})
test('商品新增、下架、改价不改变历史订单',async()=>{
  const p=(await admin()).products[0]
  await admin('manage/product',{...p,id:undefined,title:'新品测试'})
  await admin('manage/product',{...p,active:0,price:4999})
  await student('cart',{id:p.id,qty:1},400)
  const o=(await student('orders')).find(o=>o.status==='已完成')
  assert.equal(o.items[0].price,3900)
})
test('管理员上传图片后可读取原图，拒绝错误格式',async()=>{
  const p=(await admin()).products[1]
  await admin('manage/product',{...p,upload:'data:image/png;base64,YWJj'},400)
  const pixel='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lFoAAAAASUVORK5CYII='
  await admin('manage/product',{...p,upload:'data:image/png;base64,'+pixel})
  const id=(await student()).products[1].image
  assert.equal(id,9)
  const photo=await fetch('http://127.0.0.1:'+server.address().port+'/api/photos/'+id)
  assert.equal(photo.headers.get('content-type'),'image/png')
  assert.equal(Buffer.from(await photo.arrayBuffer()).toString('base64'),pixel)
})
test('旧目录升级不覆盖已修改的商品、上传图片或订单，重启不重复导入',()=>{
  const folder=mkdtempSync(join(tmpdir(),'dongqin-test-'))
  const path=join(folder,'upgrade.db')
  let db=database(path)
  try {
    db.run('DELETE FROM products WHERE image<0')
    db.run('PRAGMA user_version=0')
    db.run("INSERT INTO photos VALUES (9,'image/png',?)",Buffer.from([1,2,3]))
    db.run('UPDATE products SET image=9,stock=4,price=100 WHERE id=1')
    db.run("INSERT INTO orders VALUES ('test',2,'测试','13800000000','',100,'已完成','123456',1,1)")
    db.run("INSERT INTO order_items(order_id,product_id,title,image,price,qty) VALUES ('test',1,'旧款',9,100,1)")
    for(let i=0;i<2;i++){
      db.close()
      db=database(path)
      assert.equal(db.get('SELECT count(*) n FROM products').n,18)
      assert.equal(db.get('SELECT count(*) n FROM products WHERE image<0').n,9)
      assert.equal(db.get('SELECT price FROM products WHERE stock=4 AND image=9').price,100)
      assert.equal(db.get('SELECT title FROM order_items WHERE image=9').title,'旧款')
    }
  }finally{db.close();rmSync(folder,{recursive:true,force:true})}
})
test('新品支持加购和下单，订单图片保留正确编号',async()=>{
  const p=(await other()).products.find(p=>p.title==='小海鸥毛绒挂件')
  assert.equal(p.image,-2)
  await other('cart',{id:p.id,qty:2})
  const {id,total}=await other('orders',order({items:[{id:p.id,qty:2,price:p.price}],fromCart:true}),201)
  assert.equal(total,5800)
  assert.equal((await other('orders')).find(o=>o.id===id).items[0].image,-2)
})
