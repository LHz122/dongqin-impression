import { createApp } from 'vue'
import '@fontsource/ma-shan-zheng/index.css'
import './styles/style.css'
import './styles/coast.css'
import App from './App.vue'
import Photo from './components/Photo.vue'
import { notify,classic } from './stores/shop.js'

document.body.classList.toggle('coastal',!classic)
const app = createApp(App)
app.component('Photo', Photo)
app.config.errorHandler = e => {
  console.error(e)
  notify(e.message || '操作失败，请重试')
}
app.mount('#app')
