import express from 'express'
import { execFile } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { shop } from './app.js'

mkdirSync('data',{recursive:true})
const app=shop('data/dongqin.db')
app.use(express.static('dist'))
const port=Number(process.env.PORT || 3210)
const host=process.env.LISTEN_HOST || '127.0.0.1'
app.listen(port,host,()=>{
  const url='http://127.0.0.1:'+port+'/'
  console.log('东秦印象  '+url)
  if(process.platform==='win32' && process.argv.includes('--open'))
    execFile('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true})
})
setInterval(app.locals.expire,30000).unref()
