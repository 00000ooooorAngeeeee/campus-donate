<template>
  <aside class="side">
    <div class="side-brand"><span class="logo">拾</span>拾光 管理后台</div>

    <nav aria-label="管理后台导航">
      <RouterLink
        v-for="item in NAV"
        :key="item.to"
        :to="item.to"
        class="side-link"
        :class="{ on: isActive(item.to) }"
      >
        {{ item.label }}
      </RouterLink>
    </nav>

    <div class="side-foot">
      管理员 {{ adminNo || '-' }}<br />学生资助中心
    </div>
  </aside>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router'

// 后台侧栏壳：导航固定三条，高亮跟随当前路由；
// 账号信息由布局层传入，侧栏自身不关心登录态从哪来
interface Props {
  adminNo?: string
}

withDefaults(defineProps<Props>(), {
  adminNo: '',
})

const NAV = [
  { to: '/admin/items', label: '物品管理' },
  { to: '/admin/redeem', label: '核销台' },
  { to: '/admin/dashboard', label: '统计看板' },
]

const route = useRoute()

function isActive(path: string): boolean {
  return route.path === path || route.path.startsWith(path + '/')
}
</script>

<style scoped>
.side {
  width: 200px;
  flex: none;
  background: var(--c-ink-800);
  color: var(--c-white);
  display: flex;
  flex-direction: column;
  padding: 0 0 var(--sp-16);
}

.side-brand {
  height: 58px;
  display: flex;
  align-items: center;
  padding: 0 var(--sp-16);
  font-size: var(--fs-14);
  font-weight: 600;
  letter-spacing: 0.3px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.logo {
  width: 22px;
  height: 22px;
  border-radius: var(--r-4);
  background: var(--c-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  margin-right: var(--sp-8);
}

nav {
  padding: var(--sp-12) 0;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.side-link {
  padding: var(--sp-8) var(--sp-16);
  font-size: var(--fs-14);
  color: rgba(255, 255, 255, 0.72);
  border-left: 2px solid transparent;
}

.side-link:hover {
  color: var(--c-white);
  background: rgba(255, 255, 255, 0.04);
  text-decoration: none;
}

.side-link.on {
  background: rgba(255, 255, 255, 0.07);
  color: var(--c-white);
  border-left-color: var(--c-primary);
  font-weight: 500;
}

.side-foot {
  padding: var(--sp-12) var(--sp-16) 0;
  font-size: var(--fs-12);
  color: rgba(255, 255, 255, 0.45);
  line-height: 1.9;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}
</style>
