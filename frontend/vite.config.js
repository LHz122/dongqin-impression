import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins:[vue()],
  build:{outDir:'../dist',emptyOutDir:true},
  server:{
    host:'127.0.0.1',
    proxy:{'/api':'http://127.0.0.1:3210'},
    fs:{allow:['./','../shared/','../node_modules/'].map(path=>fileURLToPath(new URL(path,import.meta.url)))}
  }
})
