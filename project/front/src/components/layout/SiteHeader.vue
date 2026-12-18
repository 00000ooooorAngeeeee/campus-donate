<template>
  <header class="site-header">
    <a class="skip-link" href="#main-content">跳到主内容</a>
    <div class="inner">
      <RouterLink to="/discover" class="brand">
        <span class="logo">流</span>
        <span class="brand-name">钱塘流物 · 校园旧物捐赠</span>
      </RouterLink>

      <nav class="nav" aria-label="主导航">
        <RouterLink
          v-for="item in NAV"
          :key="item.to"
          :to="item.to"
          class="nav-link"
          active-class="on"
          :aria-current="route.path.startsWith(item.to) ? 'page' : undefined"
        >
          {{ item.label }}
        </RouterLink>
      </nav>

      <div class="userbox">
        <template v-if="userStore.userInfo">
          <span class="avatar" aria-hidden="true">{{ initial }}</span>
          <span class="who"
            >{{ userStore.userInfo.name }} · {{ userStore.userInfo.studentNo }}</span
          >
          <RouterLink v-if="userStore.isAdmin" to="/admin/items" class="action"
            >管理后台</RouterLink
          >
          <button type="button" class="action" @click="onLogout">退出</button>
        </template>
        <RouterLink
          v-else
          class="login"
          :to="{ path: '/login', query: { redirect: route.fullPath } }"
        >
          登录
        </RouterLink>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'

// 用户端顶栏：未登录也能浏览发现页，登录入口带回跳参数（原型 02 页脚说明）
const NAV = [
  { to: '/discover', label: '发现' },
  { to: '/donate', label: '捐赠' },
  { to: '/my/records', label: '我的记录' },
]

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const initial = computed(() => userStore.userInfo?.name.charAt(0) ?? '?')

async function onLogout(): Promise<void> {
  await userStore.logout()
  router.push('/discover')
}
</script>

<style scoped>
.site-header {
  position: relative;
  background: var(--c-white);
  border-bottom: 1px solid var(--c-line-soft);
}

/* 键盘用户第一个 Tab 就能跳过导航，直达主内容 */
.skip-link {
  position: absolute;
  left: var(--sp-16);
  top: -40px;
  z-index: 20;
  padding: var(--sp-8) var(--sp-12);
  background: var(--c-white);
  border: 1px solid var(--c-primary);
  border-radius: var(--r-4);
  color: var(--c-primary);
  font-size: var(--fs-12);
}

.skip-link:focus {
  top: var(--sp-8);
  text-decoration: none;
}

.inner {
  max-width: 1280px;
  margin: 0 auto;
  height: 58px;
  padding: 0 var(--sp-32);
  display: flex;
  align-items: center;
  gap: var(--sp-32);
}

.brand {
  display: flex;
  align-items: center;
  gap: var(--sp-8);
  color: var(--c-ink-800);
  font-size: var(--fs-14);
  font-weight: 600;
  flex: none;
}

.brand:hover {
  text-decoration: none;
}

.logo {
  width: 26px;
  height: 26px;
  border-radius: var(--r-8);
  background: var(--c-primary);
  color: var(--c-white);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--fs-12);
}

.nav {
  display: flex;
  align-items: center;
  gap: var(--sp-24);
}

.nav-link {
  color: var(--c-ink-600);
  font-size: var(--fs-14);
  padding: var(--sp-4) 0;
  border-bottom: 2px solid transparent;
  transition: color var(--dur-fast) var(--dur-ease);
}

.nav-link:hover {
  color: var(--c-ink-800);
  text-decoration: none;
}

.nav-link.on {
  color: var(--c-primary);
  font-weight: 600;
  border-bottom-color: var(--c-primary);
}

.userbox {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: var(--sp-12);
  font-size: var(--fs-12);
  color: var(--c-ink-600);
}

.avatar {
  width: 26px;
  height: 26px;
  border-radius: var(--r-pill);
  background: var(--c-primary-s);
  color: var(--c-primary-d);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
}

.action {
  color: var(--c-ink-400);
  font-size: var(--fs-12);
}

.action:hover {
  color: var(--c-primary);
  text-decoration: none;
}

.login {
  height: 30px;
  padding: 0 var(--sp-16);
  border: 1px solid var(--c-primary);
  border-radius: var(--r-8);
  color: var(--c-primary);
  display: inline-flex;
  align-items: center;
}

.login:hover {
  background: var(--c-primary-s);
  text-decoration: none;
}

@media (max-width: 900px) {
  .inner {
    /* 窄屏改成两行：导航独占第二行，不靠隐藏用户名/导航换空间 */
    height: auto;
    min-height: 58px;
    padding: var(--sp-8) var(--sp-16);
    flex-wrap: wrap;
    gap: var(--sp-8) var(--sp-16);
  }

  .nav {
    order: 3;
    width: 100%;
    gap: var(--sp-16);
  }
}

@media (max-width: 560px) {
  .brand,
  .userbox {
    flex: 1 1 100%;
  }

  .userbox {
    margin-left: 0;
  }
}
</style>
