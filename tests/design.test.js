import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {shop} from '../backend/app.js'
import {database} from '../backend/db/database.js'

const a={name:'听海',year:'2025',ink:'navy',font:'sans'}
const b={name:'听海',year:'2025',ink:'gold',font:'serif'}
const cup=(custom,qty=1)=>({id:7,price:6900,qty,custom})
const order=(items,fromCart=false)=>({items,fromCart,token:randomUUID(),contact:'测试',phone:'13800000000'})

async function setup(t){
  const app=shop()
  const server=app.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{server.close();app.locals.close()})
  return async function client(name){
    let cookie=''
    async function request(path='state',data,expected=200){
      const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{
        method:data?'POST':'GET',body:JSON.stringify(data),headers:{cookie,'content-type':'application/json'}
      })
      cookie=response.headers.get('set-cookie')?.split(';')[0]||cookie
      const body=await response.json()
      assert.equal(response.status,expected,JSON.stringify(body))
      return body
    }
    await request()
    if(name)await request('auth',{action:'login',name,password:name+'123'})
    return request
  }
}
test('游客定制、登录合并、改量、移除和勾选结算均按印字区分',async t=>{
  const client=await setup(t)
  const student=await client('student'),guest=await client()
  await student('cart',cup(a))
  await guest('cart',cup(a))
  await guest('cart',cup(b))
  await guest('cart',cup())
  await guest('auth',{action:'login',name:'student',password:'student123'})
  let bag=(await guest()).cart
  assert.equal(bag.length,3)
  assert.equal(bag.find(x=>x.custom?.ink==='navy').qty,2)
  await guest('cart',cup(b,3))
  await guest('cart',cup(undefined,0))
  await guest('orders',order([cup({...b,name:'另一个人'},3)],true),409)
  await guest('orders',order([cup(b,3)],true),201)
  assert.deepEqual((await student()).cart,[{id:7,qty:2,custom:a}])
})
test('同商品多份定制，核价、单据、后台备货和退库存一致',async t=>{
  const client=await setup(t)
  const user=await client('student'),admin=await client('admin')
  const stock=async()=>(await user()).products.find(p=>p.id===7).stock
  const n=await stock()
  await user('orders',order([cup(a,n),cup(b)]),409)
  assert.equal(await stock(),n)
  const data=order([cup(a,2),cup(b),cup()])
  const result=await user('orders',data,201)
  assert.deepEqual(await user('orders',data,201),result)
  assert.equal(result.total,27600)
  assert.equal(await stock(),n-4)
  await user('orders/'+result.id,{action:'pay'})
  for(const list of [await user('orders'),await admin('manage/orders')]){
    assert.equal(list[0].items.length,3)
    assert.deepEqual(list[0].items.find(i=>i.custom?.ink==='gold').custom,b)
  }
  await user('orders/'+result.id,{action:'cancel'})
  assert.equal(await stock(),n)
})
test('服务端拒绝非法印字、无效年级、非定制商品、伪造价格及重复行',async t=>{
  const client=await setup(t),user=await client('student')
  for(const bad of [{name:''},{name:'ABCDEFGHIJK'},{name:'<b>海</b>'},{year:'202'},{ink:'toString'},{font:'hello'}]){
    const item=cup({...a,...bad})
    await user('cart',item,400)
    await user('orders',order([item]),400)
  }
  await user('cart',{id:2,qty:1,custom:a},400)
  await user('orders',order([{...cup(a),price:1}]),409)
  await user('orders',order([cup(a),cup({...a,name:' 听海 '})]),400)
  await user('orders',order([{id:1,price:3900,qty:1,custom:a},{id:3,price:2800,qty:1,custom:b}]),201)
  assert.equal((await user()).cart.length,0)
})
test('从旧版表升级，普通购物袋、历史订单与外键完整保留',t=>{
  const folder=mkdtempSync(join(tmpdir(),'dq-design-'))
  const path=join(folder,'test.db')
  let db=database(path)
  try{
    db.run('DROP TABLE cart')
    db.run('DROP TABLE order_items')
    db.run('CREATE TABLE cart(user_id INTEGER,product_id INTEGER,qty INTEGER,PRIMARY KEY(user_id,product_id))')
    db.run('CREATE TABLE order_items(order_id TEXT,product_id INTEGER,title TEXT,image INTEGER,price INTEGER,qty INTEGER,PRIMARY KEY(order_id,product_id))')
    db.run('INSERT INTO cart VALUES(2,7,2)')
    db.run("INSERT INTO orders VALUES('old',2,'测试','13800000000','',6900,'已完成','123456',0,0)")
    db.run("INSERT INTO order_items VALUES('old',7,'旧版保温杯',6,6900,1)")
    db.run('PRAGMA user_version=2')
    db.close()
    db=database(path)
    assert.equal(db.get('SELECT qty FROM cart WHERE design=?','').qty,2)
    assert.equal(db.get('SELECT title FROM order_items WHERE design=?','').title,'旧版保温杯')
    assert.deepEqual(db.all('PRAGMA foreign_key_check'),[])
    assert.equal(db.get('PRAGMA user_version').user_version,3)
  }finally{db.close();rmSync(folder,{recursive:true,force:true})}
})
