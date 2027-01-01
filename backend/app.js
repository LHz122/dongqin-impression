import express from 'express'
import { randomBytes, randomInt } from 'node:crypto'
import { database, hash, verify } from './db/database.js'
import { categories, catalog, paymentWindow, uploadStart, customProducts, designKey, designProblem } from '#shared'

function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message),{status})
}
const int = (n,min,max) => Number.isSafeInteger(n) && n>=min && n<=max
function variant(id,custom){
  if(custom==null)return ''
  check(customProducts.includes(id),'该商品暂不提供定制')
  const error=designProblem(custom)
  check(!error,error)
  return designKey(custom)
}
function readLine({design,...line}){
  if(!design)return line
  const [name,year,font,ink]=JSON.parse(design)
  return {...line,custom:{name,year,font,ink}}
}
const field = (v,max,min=1) => {
  check(typeof v==='string' && v.trim().length>=min && v.trim().length<=max,'请检查填写内容和长度')
  return v.trim()
}
export function shop(path=':memory:') {
  const app = express()
  app.enable('case sensitive routing')
  app.enable('strict routing')
  const { get, all, run, atomic, close } = database(path)
  app.locals.close = close
  app.disable('x-powered-by')
  app.use(express.json({limit:'4.1mb'}))
  app.get('/api/photos/:id',(req,res)=>{
    const photo=get('SELECT * FROM photos WHERE id=?',req.params.id)
    check(photo,'图片不存在',404)
    res.set('X-Content-Type-Options','nosniff').type(photo.mime).send(Buffer.from(photo.content))
  })
  const product = id => {
    check(int(id,1,1e9),'商品编号无效')
    const p = get('SELECT * FROM products WHERE id=?',id)
    check(p,'商品不存在',404)
    return p
  }
  function transition(o,status,message,actor) {
    if (status==='已取消') {
      for (const line of all('SELECT * FROM order_items WHERE order_id=?',o.id))
        run('UPDATE products SET stock=stock+?,revision=revision+1 WHERE id=?',line.qty,line.product_id)
    }
    const now=Date.now()
    run('UPDATE orders SET status=?,updated=? WHERE id=?',status,now,o.id)
    run('INSERT INTO order_events(order_id,actor,message,created) VALUES (?,?,?,?)',o.id,actor,message,now)
  }
  const expire = () => atomic(() => {
    for (const order of all('SELECT * FROM orders WHERE status=? AND created<=?','待付款',Date.now()-paymentWindow))
      transition(order,'已取消','支付超时，库存已退回',null)
  })
  app.locals.expire = expire
  app.use('/api',(req,res,next)=>{
    res.set('Cache-Control','no-store')
    if(req.method!=='GET') {
      check(req.is('application/json'),'请求格式错误',415)
      if(req.headers.origin) check(new URL(req.headers.origin).host===req.headers.host,'来源无效',403)
    }
    expire()
    const key=req.headers.cookie?.match(/(?:^|; *)dq=([a-f0-9]{64})(?:;|$)/)?.[1] || ''
    const user = get('SELECT u.id,u.name,u.role FROM sessions s JOIN users u ON s.user_id=u.id WHERE s.key=? AND s.expires>?',key,Date.now())
    req.sessionFor = id => {
      const token=randomBytes(32).toString('hex')
      const life=7*86400000
      run('DELETE FROM sessions WHERE key=? OR expires<=?',key,Date.now())
      run('INSERT INTO sessions VALUES (?,?,?)',token,id,Date.now()+life)
      res.cookie('dq',token,{httpOnly:true,sameSite:'strict',maxAge:life})
    }
    if(!user) {
      check(req.method==='GET' && req.path==='/state','会话已过期，请刷新页面',401)
      const id=run('INSERT INTO users DEFAULT VALUES').lastInsertRowid
      req.sessionFor(id)
      req.user={id,name:null,role:'customer'}
    } else req.user=user
    next()
  })
  app.get('/api/state',(req,res)=>{
    const user=req.user, id=user.id
    res.json({
      user,
      products:all('SELECT * FROM products ORDER BY id'),
      cart:all('SELECT product_id AS id,qty,design FROM cart WHERE user_id=? ORDER BY rowid DESC',id).map(readLine),
      favorites:all('SELECT product_id FROM favorites WHERE user_id=?',id).map(f=>f.product_id)
    })
  })
  app.post('/api/auth',(req,res)=>{
    const {action,password}=req.body
    if(action==='logout'){
      req.sessionFor(run('INSERT INTO users DEFAULT VALUES').lastInsertRowid)
      return res.json({})
    }
    const name=field(req.body.name,20,2)
    check(/^[\p{L}\d_-]+$/u.test(name),'账号限中文、字母、数字、下划线或短横线')
    check(typeof password==='string' && password.length>=6 && password.length<=64,'密码长度为 6–64 位')
    atomic(()=>{
      let account=get('SELECT * FROM users WHERE name=?',name)
      if(action==='register'){
        check(!account,'该账号已注册',409)
        account={id:run('INSERT INTO users(name,password) VALUES (?,?)',name,hash(password)).lastInsertRowid}
      } else check(action==='login' && account && verify(password,account.password),'账号或密码错误',401)
      if(!req.user.name){
        const uid=req.user.id
        run('INSERT OR IGNORE INTO favorites SELECT ?, product_id FROM favorites WHERE user_id=?',account.id,uid)
        run('INSERT INTO cart(user_id,product_id,qty,design) SELECT ?,product_id,qty,design FROM cart WHERE user_id=? ON CONFLICT(user_id,product_id,design) DO UPDATE SET qty=min(99,cart.qty+excluded.qty)',account.id,uid)
        run('DELETE FROM users WHERE id=?',uid)
      }
      req.sessionFor(account.id)
    })
    res.json({})
  })
  app.post('/api/favorite',(req,res)=>{
    const p=product(req.body.id)
    run(req.body.on?'INSERT OR IGNORE INTO favorites VALUES (?,?)':'DELETE FROM favorites WHERE user_id=? AND product_id=?',req.user.id,p.id)
    res.json({})
  })
  app.post('/api/cart',(req,res)=>{
    const {id,qty}=req.body,p=product(id)
    check(int(qty,0,99),'单款最多购买 99 件')
    const design=variant(id,req.body.custom)
    if(!qty) run('DELETE FROM cart WHERE user_id=? AND product_id=? AND design=?',req.user.id,id,design)
    else {
      check(p.active && p.stock>=qty,'库存不足或商品已下架，请调整数量')
      run('INSERT OR REPLACE INTO cart(user_id,product_id,qty,design) VALUES (?,?,?,?)',req.user.id,id,qty,design)
    }
    res.json({})
  })

  app.use('/api',(req,res,next)=>{
    check(req.user.name,'请先登录',401)
    if(req.path.startsWith('/manage')) check(req.user.role==='admin','仅管理员可操作',403)
    next()
  })
  app.post('/api/orders',(req,res)=>{
    const {items,phone,fromCart,token}=req.body
    check(typeof token==='string' && /^[a-z0-9-]{16,64}$/i.test(token),'结算凭证无效')
    const contact=field(req.body.contact,20),note=field(req.body.note??'',120,0)
    check(typeof phone==='string' && /^1[3-9]\d{9}$/.test(phone),'请输入 11 位手机号')
    check(Array.isArray(items) && items.length>0 && items.length<=100,'请选择有效商品')
    const now=Date.now(),id='DQ'+now+randomInt(100,1000),uid=req.user.id
    const receipt=atomic(()=>{
      // A retried request after a lost response must not reserve stock twice.
      const previous=get('SELECT o.id,o.total FROM orders o JOIN order_requests r ON r.order_id=o.id WHERE r.user_id=? AND r.token=?',uid,token)
      if(previous) return previous
      let total=0
      const seen=new Set(),qtyByProduct=new Map()
      const lines=items.map(i=>{
        const p=product(i?.id)
        const design=variant(p.id,i.custom),key=p.id+':'+design
        check(!seen.has(key),'请勿重复提交同款商品')
        seen.add(key)
        check(p.active && int(i.qty,1,99) && p.stock>=i.qty,p.title+' 库存不足或已下架',409)
        qtyByProduct.set(p.id,(qtyByProduct.get(p.id)||0)+i.qty)
        check(qtyByProduct.get(p.id)<=99,'同款商品含不同定制合计限购 99 件')
        check(i.price===p.price,'价格有变动，请重新结算',409)
        if(fromCart) check(get('SELECT qty FROM cart WHERE user_id=? AND product_id=? AND design=?',uid,p.id,design)?.qty===i.qty,'购物车已变更，请重新结算',409)
        total+=p.price*i.qty
        run('UPDATE products SET stock=stock-?,revision=revision+1 WHERE id=?',i.qty,p.id)
        if(fromCart) run('DELETE FROM cart WHERE user_id=? AND product_id=? AND design=?',uid,p.id,design)
        return {...p,qty:i.qty,design}
      })
      run('INSERT INTO orders VALUES (?,?,?,?,?,?,?,?,?,?)',id,uid,contact,phone,note,total,'待付款',String(randomInt(100000,1000000)),now,now)
      for(const p of lines) run('INSERT INTO order_items(order_id,product_id,title,image,price,qty,design) VALUES (?,?,?,?,?,?,?)',id,p.id,p.title,p.image,p.price,p.qty,p.design)
      transition({id},'待付款','提交订单，库存保留 30 分钟',uid)
      run('INSERT INTO order_requests VALUES (?,?,?)',uid,token,id)
      return {id,total}
    })
    res.status(201).json(receipt)
  })
  app.get(['/api/orders','/api/manage/orders'],(req,res)=>{
    const manage=req.path==='/api/manage/orders'
    const orders=manage?all('SELECT * FROM orders ORDER BY created DESC'):all('SELECT * FROM orders WHERE user_id=? ORDER BY created DESC',req.user.id)
    for(const o of orders) {
      if(manage || o.status!=='待自提') delete o.code
      o.items=all('SELECT * FROM order_items WHERE order_id=?',o.id).map(readLine)
      o.events=all('SELECT message,created FROM order_events WHERE order_id=? ORDER BY id',o.id)
    }
    res.json(orders)
  })
  app.post('/api/orders/:id',(req,res)=>{
    const {action,code}=req.body
    atomic(()=>{
      const o=get('SELECT * FROM orders WHERE id=?',req.params.id)
      check(o,'订单不存在',404)
      const {id,role}=req.user
      if(action==='ready' || action==='collect') {
        check(role==='admin','仅管理员可操作',403)
        if(action==='ready' && o.status==='待备货') return transition(o,'待自提','备货完成，请凭取货码自提',id)
        if(action==='collect' && o.status==='待自提'){
          check(code===o.code,'取货码不正确')
          return transition(o,'已完成','取货码核验成功，已取货',id)
        }
      } else {
        check(o.user_id===id,'无权操作此订单',403)
        if(action==='pay' && o.status==='待付款') return transition(o,'待备货','模拟支付成功，等待备货',id)
        if(action==='cancel' && ['待付款','待备货'].includes(o.status))
          return transition(o,'已取消',o.status==='待备货'?'订单取消，模拟退款成功':'已取消订单，库存已退回',id)
      }
      check(false,'订单状态已变化，请刷新查看',409)
    })
    res.json({})
  })
  app.post('/api/manage/product',(req,res)=>{
    const {id,price,stock,category,revision,active,upload}=req.body
    let {image}=req.body
    const title=field(req.body.title,30),description=field(req.body.description,300)
    check(categories.includes(category) && int(price,1,9999999) && int(stock,0,999999) && int(active,0,1),'请检查商品分类、价格与库存')
    check(!get('SELECT id FROM products WHERE title=? AND id<>?',title,id||0),'该商品名已存在',409)
    atomic(()=>{
      if(id) check(product(id).revision===revision,'商品或库存有变动，请刷新后重新编辑',409)
      if(upload){
        check(typeof upload==='string' && /^data:image\/(png|jpeg|webp);base64,/.test(upload),'仅支持 PNG、JPEG 或 WebP 图片')
        const bytes=Buffer.from(upload.slice(upload.indexOf(',')+1),'base64')
        const magic=bytes.subarray(0,12).toString('hex')
        const mime=magic.startsWith('89504e470d0a1a0a')?'image/png':
          magic.startsWith('ffd8ff')?'image/jpeg':/^52494646.{8}57454250/.test(magic)?'image/webp':null
        check(mime && bytes.length<=3145728,'图片格式无效或超过 3 MB')
        image=get('SELECT coalesce(max(id)+1,?) AS next FROM photos',uploadStart).next
        run('INSERT INTO photos VALUES (?,?,?)',image,mime,bytes)
      }
      check(int(image,uploadStart-catalog.length,1e9) && (image<uploadStart || get('SELECT 1 FROM photos WHERE id=?',image)),'图片无效')
      const fields=[title,category,price,stock,image,description,active]
      if(id) run('UPDATE products SET title=?, category=?,price=?,stock=?,image=?,description=?,active=?,revision=revision+1 WHERE id=?',...fields,id)
      else run('INSERT INTO products(title,category,price,stock,image,description,active) VALUES(?,?,?,?,?,?,?)',...fields)
    })
    res.json({})
  })
  app.use('/api',(req,res)=>res.status(404).json({error:'接口不存在'}))
  app.use((err,req,res,next)=>{
    if(!err.status) console.error(err)
    res.status(err.status||500).json({error:err.status ? err.message : '服务器繁忙，请重试'})
  })
  return app
}
