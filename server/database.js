import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { catalog, categories, sampleId, uploadStart } from '../shared.js'

export function hash(password, salt = randomBytes(16).toString('hex')) {
  return salt + '.' + scryptSync(password, salt, 64).toString('hex')
}
export function verify(password, saved) {
  return timingSafeEqual(Buffer.from(saved), Buffer.from(hash(password, saved.split('.')[0])))
}

export function database(path) {
  const db = new DatabaseSync(path)
  db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'))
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
  return { get, all, run, atomic, close:()=>db.close() }
}
