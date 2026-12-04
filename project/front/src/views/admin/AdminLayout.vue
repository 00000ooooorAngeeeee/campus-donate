<template>
  <div class="admin">
    <AdminSidebar :admin-no="userStore.userInfo?.studentNo || ''" />

    <div class="main">
      <header class="admin-top">
        <h2>{{ pageTitle }}</h2>
        <div class="right">
          <slot name="topbar">
            <span>{{ uiStore.topbarText || `今天是 ${today}` }}</span>
          </slot>
          <a role="button" tabindex="0" @click="onLogout" @keydown.enter="onLogout">退出登录</a>
        </div>
      </header>
      <main class="body">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
// Element Plus 样式只在后台布局引入一次：随 /admin 懒加载分包，
// 用户端首屏 bundle 不含 EP（技术约束：EP 仅 /admin 路由下使用）
import 'element-plus/dist/index.css'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useUiStore } from '@/stores/ui'
import AdminSidebar from '@/components/layout/AdminSidebar.vue'
import dayjs from 'dayjs'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const uiStore = useUiStore()

const TITLES: Record<string, string> = {
  'admin-items': '物品管理',
  'admin-redeem': '核销台',
  'admin-dashboard': '统计看板',
}

const pageTitle = computed(() => TITLES[String(route.name)] ?? '管理后台')
const today = dayjs().format('YYYY-MM-DD')

async function onLogout(): Promise<void> {
  await userStore.logout()
  router.push('/login')
}
</script>

<style>
/* 后台壳只保留布局样式；侧栏与顶部栏的配色全部来自 tokens.css。
   Element Plus 主题变量做一层"变量转接"，让 EP 组件与用户端共用同一套色板 */
.admin {
  --el-color-primary: var(--c-primary);
  --el-color-primary-light-3: var(--c-primary-500);
  --el-color-primary-light-5: var(--c-primary-400);
  --el-color-primary-light-7: var(--c-primary-300);
  --el-color-primary-light-8: var(--c-primary-200);
  --el-color-primary-light-9: var(--c-primary-100);
  --el-color-primary-dark-2: var(--c-primary-d);
  --el-color-success: var(--c-success);
  --el-color-warning: var(--c-warning);
  --el-color-danger: var(--c-danger);
  --el-color-error: var(--c-danger);
  --el-color-danger-light-8: var(--c-danger-s);
  --el-border-radius-base: 6px;
  --el-font-size-base: 13px;

  display: flex;
  min-height: 100vh;
}

.main {
  flex: 1;
  background: var(--c-bg);
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.admin-top {
  height: 58px;
  background: var(--c-white);
  border-bottom: 1px solid var(--c-line-soft);
  display: flex;
  align-items: center;
  padding: 0 var(--sp-24);
  gap: var(--sp-16);
  flex: none;
}

.admin-top h2 {
  margin: 0;
  font-size: var(--fs-16);
  font-weight: 600;
}

.admin-top .right {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: var(--sp-12);
  font-size: var(--fs-12);
  color: var(--c-ink-600);
}

.admin-top .right a {
  cursor: pointer;
}

.admin-top .right a:hover {
  text-decoration: underline;
}

.body {
  padding: var(--sp-24) var(--sp-24) var(--sp-32);
  flex: 1;
}
</style>
