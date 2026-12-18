<template>
  <aside class="side">
    <div class="side-brand"><span class="logo">流</span>钱塘流物 管理后台</div>

    <nav aria-label="管理后台导航">
      <RouterLink
        v-for="item in NAV"
        :key="item.to"
        :to="item.to"
        class="side-link"
        :class="{ on: isActive(item.to) }"
        :aria-current="isActive(item.to) ? 'page' : undefined"
      >
        {{ item.label }}
      </RouterLink>
    </nav>

    <div class="side-foot">管理员 {{ adminNo || '-' }}<br />学生资助中心</div>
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
  { to: '/admin/users', label: '用户管理' },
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
  /* 0.45 的白色压在深色侧栏上只有 4.04:1，提到 0.62 才过正文阈值 */
  color: rgba(255, 255, 255, 0.62);
  line-height: 1.9;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

/* 768—1023：侧栏收窄，把宽度让给表格 */
@media (max-width: 1023px) {
  .side {
    width: 168px;
  }

  .side-brand {
    padding: 0 var(--sp-12);
    font-size: 13px;
    white-space: nowrap;
  }
}

/* <768：侧栏改为顶部横排，内容区拿回整行宽度 */
@media (max-width: 767px) {
  .side {
    width: 100%;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    padding: 0 var(--sp-12);
  }

  .side-brand {
    height: 48px;
    flex: 1;
    padding: 0;
    border-bottom: none;
  }

  nav {
    width: 100%;
    flex: none;
    flex-direction: row;
    flex-wrap: wrap;
    gap: var(--sp-4);
    padding: var(--sp-4) 0 var(--sp-8);
  }

  .side-link {
    padding: var(--sp-4) var(--sp-8);
    border-left: none;
    border-bottom: 2px solid transparent;
  }

  .side-link.on {
    border-left-color: transparent;
    border-bottom-color: var(--c-primary);
  }

  .side-foot {
    width: 100%;
    padding: var(--sp-8) 0;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
  }
}
</style>
