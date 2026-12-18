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
          <div v-if="!userStore.isAdmin" ref="notifyWrapRef" class="notify-wrap">
            <button
              type="button"
              class="notify-btn"
              :aria-expanded="notifyOpen"
              aria-haspopup="true"
              @click="toggleNotify"
            >
              通知
              <span v-if="unreadCount > 0" class="notify-badge">
                {{ unreadCount > 99 ? '99+' : unreadCount }}
              </span>
            </button>

            <div
              v-if="notifyOpen"
              class="notify-pop"
              role="dialog"
              aria-label="关注物品动态通知"
            >
              <div class="notify-hd">
                <b>物品动态通知</b>
                <button
                  v-if="unreadCount > 0"
                  type="button"
                  class="notify-read-all"
                  @click="readAll"
                >
                  全部已读
                </button>
              </div>

              <div v-if="notifyLoading && notifications.length === 0" class="notify-empty">
                加载中…
              </div>
              <div v-else-if="notifications.length === 0" class="notify-empty">
                暂无通知，收藏缺货或感兴趣的物品后，释放余量或被领走时都会提醒你。
              </div>
              <ul v-else class="notify-list">
                <li
                  v-for="item in notifications"
                  :key="item.id"
                  class="notify-item"
                  :class="{ unread: !item.readAt }"
                >
                  <button type="button" class="notify-item-btn" @click="openNotification(item)">
                    <div class="notify-item-top">
                      <span
                        class="notify-type"
                        :class="item.type === 'ITEM_RELEASED' ? 'is-release' : 'is-closed'"
                      >
                        {{ item.type === 'ITEM_RELEASED' ? '余量释放' : '已被领走' }}
                      </span>
                      <span class="notify-time">{{ formatNotifyTime(item.createdAt) }}</span>
                    </div>
                    <div class="notify-title">{{ item.title }}</div>
                    <p class="notify-content">{{ item.content }}</p>
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <span class="avatar" aria-hidden="true">{{ initial }}</span>
          <span class="who"
            >{{ userStore.userInfo.name }} · {{ userStore.userInfo.studentNo }}</span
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
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import dayjs from 'dayjs'
import { fetchMyNotifications, markNotificationRead } from '@/api/my'
import { useUserStore } from '@/stores/user'
import type { NotificationItem } from '@/types'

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

const notifyWrapRef = ref<HTMLElement | null>(null)
const notifyOpen = ref(false)
const notifyLoading = ref(false)
const notifications = ref<NotificationItem[]>([])
const unreadCount = ref(0)

async function loadNotifications(): Promise<void> {
  if (!userStore.token || userStore.isAdmin || !userStore.userInfo) {
    notifications.value = []
    unreadCount.value = 0
    return
  }
  notifyLoading.value = true
  try {
    const res = await fetchMyNotifications()
    notifications.value = res.list
    unreadCount.value = res.unreadCount
  } catch {
    // 顶栏通知拉取失败不打断页面主流程
  } finally {
    notifyLoading.value = false
  }
}

function toggleNotify(): void {
  notifyOpen.value = !notifyOpen.value
  if (notifyOpen.value) void loadNotifications()
}

async function readAll(): Promise<void> {
  try {
    const res = await markNotificationRead()
    unreadCount.value = res.unreadCount
    const nowIso = new Date().toISOString()
    notifications.value = notifications.value.map((n) => ({
      ...n,
      readAt: n.readAt ?? nowIso,
    }))
  } catch {
    // ignore
  }
}

async function openNotification(item: NotificationItem): Promise<void> {
  if (!item.readAt) {
    try {
      const res = await markNotificationRead(item.id)
      unreadCount.value = res.unreadCount
      item.readAt = new Date().toISOString()
    } catch {
      // ignore
    }
  }
  notifyOpen.value = false
  if (item.itemId) {
    void router.push(`/items/${item.itemId}`)
  }
}

function formatNotifyTime(value: string): string {
  return dayjs(value).format('MM-DD HH:mm')
}

function onDocClick(e: MouseEvent): void {
  if (!notifyOpen.value || !notifyWrapRef.value) return
  if (!notifyWrapRef.value.contains(e.target as Node)) {
    notifyOpen.value = false
  }
}

function onDocKeydown(e: KeyboardEvent): void {
  if (e.key === 'Escape') notifyOpen.value = false
}

watch(
  () => [route.fullPath, userStore.token, userStore.userInfo?.role],
  () => {
    notifyOpen.value = false
    void loadNotifications()
  },
  { immediate: true },
)

onMounted(() => {
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onDocKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onDocKeydown)
})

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

.notify-wrap {
  position: relative;
}

.notify-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 var(--sp-10, 10px);
  border: 1px solid var(--c-line);
  border-radius: var(--r-pill);
  background: var(--c-bg-soft);
  color: var(--c-ink-700);
  font-size: var(--fs-12);
  cursor: pointer;
  transition:
    border-color var(--dur-fast) var(--dur-ease),
    background var(--dur-fast) var(--dur-ease);
}

.notify-btn:hover {
  border-color: var(--c-primary);
  color: var(--c-primary);
  background: var(--c-primary-s);
}

.notify-badge {
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: var(--r-pill);
  background: var(--c-accent);
  color: var(--c-white);
  font-size: 11px;
  font-weight: 600;
  line-height: 16px;
  text-align: center;
}

.notify-pop {
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
  z-index: 40;
  width: min(340px, 90vw);
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-radius: var(--r-8);
  box-shadow: var(--sh-3);
  overflow: hidden;
}

.notify-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--sp-12) var(--sp-16);
  border-bottom: 1px solid var(--c-line-soft);
  font-size: var(--fs-12);
}

.notify-hd b {
  font-size: var(--fs-13, 13px);
  color: var(--c-ink-800);
}

.notify-read-all {
  color: var(--c-primary);
  font-size: var(--fs-12);
}

.notify-read-all:hover {
  text-decoration: underline;
}

.notify-empty {
  padding: var(--sp-24) var(--sp-16);
  text-align: center;
  color: var(--c-ink-400);
  font-size: var(--fs-12);
  line-height: 1.7;
}

.notify-list {
  max-height: 360px;
  overflow-y: auto;
  list-style: none;
  margin: 0;
  padding: 0;
}

.notify-item + .notify-item {
  border-top: 1px solid var(--c-line-soft);
}

.notify-item.unread {
  background: #f5faf6;
}

.notify-item-btn {
  display: block;
  width: 100%;
  padding: var(--sp-12) var(--sp-16);
  text-align: left;
}

.notify-item-btn:hover {
  background: var(--c-bg-soft);
}

.notify-item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}

.notify-type {
  padding: 1px 6px;
  border-radius: var(--r-4);
  font-size: 11px;
  font-weight: 600;
}

.notify-type.is-release {
  background: var(--c-primary-s);
  color: var(--c-primary-d);
}

.notify-type.is-closed {
  background: var(--c-bg-soft);
  color: var(--c-ink-600);
}

.notify-time {
  font-size: 11px;
  color: var(--c-ink-400);
}

.notify-title {
  font-size: var(--fs-12);
  font-weight: 600;
  color: var(--c-ink-800);
  margin-bottom: 2px;
}

.notify-content {
  margin: 0;
  font-size: var(--fs-12);
  color: var(--c-ink-600);
  line-height: 1.6;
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
