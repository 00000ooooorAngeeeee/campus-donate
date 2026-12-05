import { createApp } from 'vue'
import { createPinia } from 'pinia'
// 先 token 后基线：base.css 依赖 tokens.css 的变量
import '@/styles/tokens.css'
import '@/styles/base.css'
import App from './App.vue'
import router from './router'
import { showToast } from '@/composables/useToast'

const app = createApp(App)

// 兜底：路由组件之外的未处理异常（事件回调、异步链等）在这里上报并提示。
// 页面渲染错误由 ErrorBoundary 先接住，不会重复弹提示。
let lastGlobalErrorAt = 0
app.config.errorHandler = (err, _instance, info) => {
  console.error('[全局异常]', info, err)
  const now = Date.now()
  if (now - lastGlobalErrorAt < 1500) return
  lastGlobalErrorAt = now
  showToast('页面出现异常', 'error', '请刷新页面或重试；若反复出现，请把控制台信息反馈给我们。')
}

app.use(createPinia()).use(router).mount('#app')
