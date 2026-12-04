import { createApp } from 'vue'
import { createPinia } from 'pinia'
// 先 token 后基线：base.css 依赖 tokens.css 的变量
import '@/styles/tokens.css'
import '@/styles/base.css'
import App from './App.vue'
import router from './router'

createApp(App).use(createPinia()).use(router).mount('#app')
