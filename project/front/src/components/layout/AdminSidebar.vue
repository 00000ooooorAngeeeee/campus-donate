<template>
  <aside class="side">
    <div class="side-brand">
      <span class="logo" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path
            d="M5 10.5c2.2-3.2 5.4-4.5 9.2-3.8 1.9.35 3.4 1.3 4.8 2.8M19 13.5c-2.2 3.2-5.4 4.5-9.2 3.8-1.9-.35-3.4-1.3-4.8-2.8"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
          <path
            d="M16.5 6.8 19.3 9.7l-3.6.3M7.5 17.2 4.7 14.3l3.6-.3"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </span>
      钱塘流物 管理后台
    </div>

    <nav aria-label="管理后台导航">
      <RouterLink
        v-for="item in NAV"
        :key="item.to"
        :to="item.to"
        class="side-link"
        :class="{ on: isActive(item.to) }"
        :aria-current="isActive(item.to) ? 'page' : undefined"
      >
        <svg class="side-ico" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path
            v-if="item.icon === 'box'"
            d="M3.5 6.8 10 3.5l6.5 3.3v6.4L10 16.5l-6.5-3.3V6.8Zm0 0L10 10m0 0 6.5-3.2M10 10v6.5"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linejoin="round"
          />
          <path
            v-else-if="item.icon === 'qr'"
            d="M4 4h4.5v4.5H4V4Zm7.5 0H16v4.5h-4.5V4ZM4 11.5h4.5V16H4v-4.5Zm7.5 0H14m2 0v4.5m-4.5-2.2H14"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            v-else-if="item.icon === 'chart'"
            d="M4 15.5h12M6.5 13V9.5m3.5 3.5V5.5m3.5 7.5V7.5"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          />
          <path
            v-else
            d="M10 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-5.5 6a5.5 5.5 0 0 1 11 0"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          />
        </svg>
        <span>{{ item.label }}</span>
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
  { to: '/admin/items', label: '物品管理', icon: 'box' },
  { to: '/admin/redeem', label: '核销台', icon: 'qr' },
  { to: '/admin/dashboard', label: '统计看板', icon: 'chart' },
  { to: '/admin/users', label: '用户管理', icon: 'users' },
] as const

const route = useRoute()

function isActive(path: string): boolean {
  return route.path === path || route.path.startsWith(path + '/')
}
</script>

<style scoped>
.side {
  width: 214px;
  flex: none;
  background: #141e19;
  color: var(--c-white);
  display: flex;
  flex-direction: column;
  padding: 0 0 var(--sp-16);
  border-right: 1px solid rgba(255, 255, 255, 0.06);
}

.side-brand {
  height: 60px;
  display: flex;
  align-items: center;
  padding: 0 var(--sp-16);
  font-size: var(--fs-14);
  font-weight: 600;
  letter-spacing: -0.01em;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.logo {
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background: linear-gradient(145deg, #358957 0%, #23613d 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 600;
  margin-right: 10px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24);
}
.logo svg {
  width: 16px;
  height: 16px;
}

nav {
  padding: 14px 10px;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.side-link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 10px;
  font-size: 13.5px;
  color: rgba(255, 255, 255, 0.68);
  transition:
    background-color var(--dur-fast) var(--dur-ease),
    color var(--dur-fast) var(--dur-ease);
}

.side-ico {
  width: 17px;
  height: 17px;
  flex: none;
  opacity: 0.85;
}

.side-link:hover {
  color: var(--c-white);
  background: rgba(255, 255, 255, 0.07);
  text-decoration: none;
}

.side-link.on {
  background: rgba(47, 125, 79, 0.28);
  color: var(--c-white);
  font-weight: 600;
  box-shadow: inset 0 0 0 1px rgba(135, 183, 157, 0.22);
}

.side-link.on .side-ico {
  color: #8ee0ad;
  opacity: 1;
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
    padding: 6px 10px;
  }

  .side-foot {
    width: 100%;
    padding: var(--sp-8) 0;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
  }
}
</style>
