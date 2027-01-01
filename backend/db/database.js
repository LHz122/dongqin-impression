import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { catalog, categories, sampleId, uploadStart } from '#shared'

export function hash(password, salt = randomBytes(16).toString('hex')) {
  return salt + '.' + scryptSync(password, salt, 64).toString('hex')
}
export function verify(password, saved) {
  return timingSafeEqual(Buffer.from(saved), Buffer.from(hash(password, saved.split('.')[0])))
}

export function database(path) {
  const db = new DatabaseSync(path)
  const schema = readFileSync(new URL('./schema.sql',import.meta.url),'utf8')
  db.exec(schema)
  const get = (sql,...args) => db.prepare(sql).get(...args)
  const all = (sql,...args) => db.prepare(sql).all(...args)
  const run = (sql,...args) => db.prepare(sql).run(...args)
  function atomic(fn) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const value = fn()
      db.exec('COMMIT')
      return value
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
  if (!get('SELECT 1 FROM users WHERE role = ?', 'admin')) atomic(() => {
    run('INSERT INTO users(name,password,role) VALUES (?,?,?)','admin',hash('admin123'),'admin')
    run('INSERT INTO users(name,password) VALUES (?,?)','student',hash('student123'))
    catalog.slice(0,uploadStart).forEach(([title,c,price,stock,description],image) =>
      run('INSERT INTO products(title,category,price,stock,image,description) VALUES (?,?,?,?,?,?)',
        title,categories[c],price,stock,image,description))
  })
  if(get('PRAGMA user_version').user_version<2) atomic(()=>{
    catalog.forEach(([title,c,price,stock,description],i)=>{
      if(i>=uploadStart)
        run('INSERT OR IGNORE INTO products(title,category,price,stock,image,description) VALUES (?,?,?,?,?,?)',
          title,categories[c],price,stock,sampleId(i),description)
    })
    run('PRAGMA user_version=2')
  })
  // Preserve every existing cart and order line as the standard (unprinted) version.
  if (get('PRAGMA user_version').user_version<3) atomic(()=>{
    for (const table of ['cart','order_items']) {
      if (all('PRAGMA table_info('+table+')').some(col=>col.name==='design')) continue
      const columns=table==='cart'?'user_id,product_id,qty':'order_id,product_id,title,image,price,qty'
      const start=schema.indexOf('CREATE TABLE IF NOT EXISTS '+table+' (')
      if(start<0) throw new Error('Missing table definition '+table)
      db.exec('ALTER TABLE '+table+' RENAME TO '+table+'_v2')
      db.exec(schema.slice(start,schema.indexOf(';',start)+1))
      db.exec('INSERT INTO '+table+' ('+columns+') SELECT '+columns+' FROM '+table+'_v2 ORDER BY rowid')
      db.exec('DROP TABLE '+table+'_v2')
    }
    db.exec('PRAGMA user_version=3')
  })
  // 2027 新品增量同步：只补插缺失商品，不覆盖现有价格/库存/上下架，不动订单。
  if (get('PRAGMA user_version').user_version<4) atomic(()=>{
    catalog.forEach(([title,c,price,stock,description],i)=>{
      if(i>=18)
        run('INSERT OR IGNORE INTO products(title,category,price,stock,image,description) VALUES (?,?,?,?,?,?)',
          title,categories[c],price,stock,sampleId(i),description)
    })
    run('PRAGMA user_version=4')
  })
  return { get, all, run, atomic, close:()=>db.close() }
}
