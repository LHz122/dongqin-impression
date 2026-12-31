import { createApp } from 'vue'
import '@fontsource/ma-shan-zheng/index.css'
import './style.css'
import './coast.css'
import App from './App.vue'
import Photo from './Photo.vue'
import { notify,classic } from './shop.js'

document.body.classList.toggle('coastal',!classic)
const app = createApp(App)
app.component('Photo', Photo)
app.config.errorHandler = e => {
  console.error(e)
  notify(e.message || '操作失败，请重试')
}
app.mount('#app')
