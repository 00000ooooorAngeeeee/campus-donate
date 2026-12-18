<template>
  <main id="main-content" class="login-page">
    <div class="login">
      <!-- 左侧品牌展示区：钱塘深绿渐变 + 液态玻璃卖点卡 -->
      <div class="lg-left">
        <svg class="lg-wave" viewBox="0 0 600 220" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 150 C140 80, 320 200, 600 105 L600 220 L0 220 Z" />
          <path
            class="lg-wave-2"
            d="M0 185 C180 120, 400 215, 600 148 L600 220 L0 220 Z"
          />
        </svg>

        <div class="lg-left-inner">
          <div class="brand">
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
            <span>钱塘流物 · 校园旧物捐赠</span>
          </div>
          <h1>把用不上的东西，<br />交到下一位同学手里</h1>
          <p class="slogan">浙江工商大学校园闲置物品公益流转平台</p>

          <div class="feat-list">
            <div class="feat">
              <span class="feat-ico" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none">
                  <path
                    d="M4 5.5A1.5 1.5 0 0 1 5.5 4h9A1.5 1.5 0 0 1 16 5.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 14.5v-9Z"
                    stroke="currentColor"
                    stroke-width="1.5"
                  />
                  <path
                    d="M7 9.5h6M10 6.5v6"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                  />
                </svg>
              </span>
              <div><b>六项填完就能捐</b><span>极简登记流程，照片前端自动压缩上传</span></div>
            </div>
            <div class="feat">
              <span class="feat-ico" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none">
                  <path
                    d="M4 6.5h9.5m0 0L11 4m2.5 2.5L11 9M16 13.5H6.5m0 0L9 11m-2.5 2.5L9 16"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </span>
              <div><b>每件物品都有流转履历</b><span>谁捐的、何时入库、被谁领走，全程可查</span></div>
            </div>
            <div class="feat">
              <span class="feat-ico" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none">
                  <path
                    d="M15.5 4.5c-6.2.4-10.3 4-10.7 10.7 6.7-.4 10.3-4.4 10.7-10.7Z"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linejoin="round"
                  />
                  <path
                    d="M5 15c2.5-2.5 4.6-4.3 7.5-6"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                  />
                </svg>
              </span>
              <div><b>缺货收藏 · 减碳可见</b><span>预约释放即时提醒，捐赠折算 CO₂e 减排</span></div>
            </div>
          </div>

          <p class="lg-station-note">钱江湾 · 金沙港双驿站 · 零交易纯公益 · 凭 8 位码线下核销</p>
        </div>
      </div>

      <!-- 右侧登录卡片区 -->
      <div class="lg-right">
        <div class="lg-card">
          <form class="lg-form" novalidate @submit.prevent="submit">
            <h2>欢迎回来</h2>
            <p class="lead-t">使用学号登录，管理员请使用后台账号</p>

          <div class="field">
            <label class="label" for="studentNo">学号 / 管理员账号</label>
            <input
              id="studentNo"
              ref="noRef"
              v-model="form.studentNo"
              class="input"
              :class="{ 'err-b': fieldError.studentNo }"
              type="text"
              placeholder="请输入学号"
              maxlength="20"
              autocomplete="username"
              :aria-invalid="!!fieldError.studentNo"
              :aria-describedby="fieldError.studentNo ? 'studentNo-error' : undefined"
              @blur="validateField('studentNo')"
              @input="fieldError.studentNo = ''"
              @keydown.enter.prevent="pwdRef?.focus()"
            />
            <div v-if="fieldError.studentNo" id="studentNo-error" class="err" aria-live="polite">
              {{ fieldError.studentNo }}
            </div>
          </div>

          <div class="field">
            <label class="label" for="password">密码</label>
            <div class="pwd-wrap">
              <input
                id="password"
                ref="pwdRef"
                v-model="form.password"
                class="input"
                :class="{ 'err-b': fieldError.password }"
                :type="showPwd ? 'text' : 'password'"
                placeholder="请输入密码"
                maxlength="64"
                autocomplete="current-password"
                :aria-invalid="!!fieldError.password"
                :aria-describedby="fieldError.password ? 'password-error' : undefined"
                @input="fieldError.password = ''"
                @keydown.enter.prevent="submit"
              />
              <button
                type="button"
                class="eye"
                :aria-label="showPwd ? '隐藏密码' : '显示密码'"
                @click="showPwd = !showPwd"
              >
                {{ showPwd ? '隐藏' : '显示' }}
              </button>
            </div>
            <div v-if="fieldError.password" id="password-error" class="err" aria-live="polite">
              {{ fieldError.password }}
            </div>
          </div>

          <div class="forgot">
            <span>忘记密码？请联系学生资助中心重置</span>
          </div>

          <button class="btn-login" type="submit" :disabled="submitting || lockSeconds > 0">
            {{
              lockSeconds > 0
                ? `已锁定，${lockSeconds}s 后可重试`
                : submitting
                  ? '登录中…'
                  : '登 录'
            }}
          </button>
        </form>

        <!-- 演示账号卡：仅开发环境显示（原型 01 交互说明第 4 条） -->
        <div v-if="isDev" class="demo">
          <b>快速填入演示账号</b>
          <button type="button" class="demo-row" @click="fill('admin', 'admin123')">
            <span>管理员</span><code>admin / admin123</code>
          </button>
          <button type="button" class="demo-row" @click="fill('2022010101', '123456')">
            <span>学生 A（有收藏与通知）</span><code>2022010101 / 123456</code>
          </button>
          <button type="button" class="demo-row" @click="fill('2022010102', '123456')">
            <span>学生 B（锁单联动演示）</span><code>2022010102 / 123456</code>
          </button>
          <button type="button" class="demo-row" @click="fill('2023010202', '123456')">
            <span>学生（无历史记录）</span><code>2023010202 / 123456</code>
          </button>
        </div>
        </div>
      </div>
    </div>

    <div class="lg-foot">《Web前端开发技术与UI设计》期末大作业 · 第三小组 · 钱塘流物</div>
  </main>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { BizError, loginSchema } from '@/types'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const isDev = import.meta.env.DEV
const form = reactive({ studentNo: '', password: '' })
const fieldError = reactive({ studentNo: '', password: '' })
const showPwd = ref(false)
const submitting = ref(false)
const noRef = ref<HTMLInputElement | null>(null)
const pwdRef = ref<HTMLInputElement | null>(null)

// 逐字段校验直接取共享 zod 定义里的对应项，避免另写一份正则让两端规则漂移
type FieldKey = keyof typeof fieldError
const fieldSchemas: Record<FieldKey, (typeof loginSchema)['shape'][FieldKey]> = {
  studentNo: loginSchema.shape.studentNo,
  password: loginSchema.shape.password,
}

// 连续 5 次失败锁定 60 秒（原型 01 交互说明第 2 条）
const failCount = ref(0)
const lockSeconds = ref(0)
let lockTimer: ReturnType<typeof setInterval> | null = null

function validateField(key: FieldKey): boolean {
  const result = fieldSchemas[key].safeParse(form[key])
  fieldError[key] = result.success ? '' : (result.error.issues[0]?.message ?? '')
  return result.success
}

function focusField(key: FieldKey): void {
  const el = key === 'studentNo' ? noRef.value : pwdRef.value
  if (!el) return
  el.scrollIntoView({ block: 'center' })
  el.focus({ preventScroll: true })
}

function fill(no: string, pwd: string): void {
  form.studentNo = no
  form.password = pwd
  fieldError.studentNo = ''
  fieldError.password = ''
}

function startLock(): void {
  lockSeconds.value = 60
  lockTimer = setInterval(() => {
    lockSeconds.value -= 1
    if (lockSeconds.value <= 0 && lockTimer) {
      clearInterval(lockTimer)
      lockTimer = null
      failCount.value = 0
    }
  }, 1000)
}

async function submit(): Promise<void> {
  if (submitting.value || lockSeconds.value > 0) return
  const parsed = loginSchema.safeParse({ studentNo: form.studentNo, password: form.password })
  if (!parsed.success) {
    // 两个字段可能同时不合法：错误各归各位，而不是只弹第一条
    fieldError.studentNo = ''
    fieldError.password = ''
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as FieldKey
      if (key in fieldError && !fieldError[key]) fieldError[key] = issue.message
    }
    // 焦点回到第一个出错的输入框，键盘用户不必自己去点
    focusField(fieldError.studentNo ? 'studentNo' : 'password')
    return
  }

  submitting.value = true
  try {
    const user = await userStore.login(parsed.data.studentNo, parsed.data.password)
    failCount.value = 0
    // 回跳优先（E-08：登录后回到原页面），仅允许站内路径防开放跳转，且按角色隔离落点
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
    if (user.role === 'ADMIN') {
      router.push(
        redirect.startsWith('/admin') && !redirect.startsWith('//') ? redirect : '/admin/items',
      )
    } else if (
      redirect.startsWith('/') &&
      !redirect.startsWith('//') &&
      !redirect.startsWith('/admin')
    ) {
      router.push(redirect)
    } else {
      router.push('/discover')
    }
  } catch (e) {
    // 服务端 1001 回传字段名：把文案落回对应输入框并聚焦
    if (e instanceof BizError && e.code === 1001 && e.field) {
      const key: FieldKey = e.field === 'studentNo' ? 'studentNo' : 'password'
      fieldError[key] = e.message
      focusField(key)
      return
    }
    failCount.value += 1
    // 失败反馈落在密码框下方，且不刷新页面（原型 01 交互说明第 5 条）
    fieldError.password = e instanceof BizError ? e.message : '登录失败，请稍后重试'
    form.password = ''
    focusField('password')
    if (failCount.value >= 5) {
      startLock()
      fieldError.password = '尝试次数过多，请稍后再试'
    }
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  noRef.value?.focus()
})

onBeforeUnmount(() => {
  if (lockTimer) clearInterval(lockTimer)
})
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--c-bg);
}
.login {
  flex: 1;
  display: flex;
  min-height: 680px;
}
.lg-left {
  position: relative;
  width: 560px;
  flex: none;
  overflow: hidden;
  background:
    radial-gradient(640px 420px at 18% 12%, rgba(91, 153, 119, 0.34), transparent 65%),
    linear-gradient(155deg, #163b28 0%, #21593a 52%, #2b6f49 100%);
  color: #fff;
  padding: 48px 56px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.lg-wave {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 200px;
  fill: rgba(255, 255, 255, 0.055);
  pointer-events: none;
}
.lg-wave-2 {
  fill: rgba(255, 255, 255, 0.045);
}
.lg-left-inner {
  position: relative;
  z-index: 1;
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 36px;
  color: rgba(255, 255, 255, 0.94);
}
.logo {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.28);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 600;
}
.logo svg {
  width: 19px;
  height: 19px;
}
.lg-left h1 {
  font-size: clamp(24px, 1.4vw + 14px, 31px);
  line-height: 1.38;
  font-weight: 700;
  margin: 0 0 10px;
  letter-spacing: -0.02em;
  color: #fff;
}
.slogan {
  color: rgba(255, 255, 255, 0.78);
  font-size: 14px;
  margin: 0 0 28px;
}
.feat-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.feat {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 13px 15px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.16);
}
.feat-ico {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.16);
  color: #e4f7ea;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  margin-top: 1px;
}
.feat-ico svg {
  width: 16px;
  height: 16px;
}
.feat b {
  display: block;
  font-size: 13.5px;
  font-weight: 600;
  color: #fff;
  margin-bottom: 2px;
}
.feat span {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.8);
}
.lg-station-note {
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.16);
  font-size: 12px;
  color: rgba(255, 255, 255, 0.78);
}
.lg-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
}
.lg-card {
  width: min(416px, 100%);
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-radius: 22px;
  box-shadow: var(--sh-2);
  padding: 36px 34px 28px;
}
.lg-form {
  width: 100%;
}
.lg-form h2 {
  margin: 0 0 6px;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--c-ink-900);
}
.lead-t {
  color: var(--c-ink-400);
  font-size: 13px;
  margin: 0 0 26px;
}
.field {
  margin-bottom: 18px;
}
.label {
  display: block;
  margin-bottom: 6px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--c-ink-700);
}
.input {
  width: 100%;
  height: 44px;
  padding: 0 14px;
  border: 1px solid var(--c-line);
  border-radius: 12px;
  background: var(--c-bg-soft);
  color: var(--c-ink-900);
  font-size: 14px;
  font-family: inherit;
  transition:
    border-color var(--dur-fast) var(--dur-ease),
    background-color var(--dur-fast) var(--dur-ease),
    box-shadow var(--dur-fast) var(--dur-ease);
}
.input:focus {
  outline: none;
  background: var(--c-white);
  border-color: var(--c-primary);
  box-shadow: var(--focus-ring);
}
.input.err-b {
  border-color: var(--c-danger);
  background: var(--c-white);
}
.pwd-wrap {
  position: relative;
}
.eye {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  border: none;
  background: none;
  color: var(--c-ink-400);
  font-size: 12px;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 6px;
}
.eye:hover {
  color: var(--c-primary);
  background: var(--c-primary-s);
}
.err {
  margin-top: 6px;
  font-size: 12px;
  color: var(--c-danger);
}
.forgot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: var(--c-ink-400);
  margin: -2px 0 22px;
}
.btn-login {
  width: 100%;
  height: 44px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(180deg, #338655 0%, #266c44 100%);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    0 2px 8px rgba(34, 94, 59, 0.24);
  transition:
    transform var(--dur-fast) var(--dur-ease),
    box-shadow var(--dur-fast) var(--dur-ease),
    filter var(--dur-fast) var(--dur-ease);
}
.btn-login:hover:not(:disabled) {
  filter: brightness(0.96);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    0 6px 16px rgba(34, 94, 59, 0.28);
}
.btn-login:active:not(:disabled) {
  transform: scale(0.985);
}
.btn-login:disabled {
  background: var(--c-ink-100);
  color: var(--c-ink-300);
  box-shadow: none;
  cursor: not-allowed;
}
.demo {
  width: 100%;
  margin-top: 22px;
  background: var(--c-bg-soft);
  border: 1px solid var(--c-line-soft);
  border-radius: 14px;
  padding: 12px 14px;
  font-size: 12px;
  color: var(--c-ink-600);
}
.demo b {
  display: block;
  color: var(--c-ink-800);
  font-weight: 600;
  margin-bottom: 8px;
}
.demo-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  border: none;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  padding: 5px 6px;
  border-radius: 8px;
  transition: background-color var(--dur-fast) var(--dur-ease);
}
.demo-row:hover {
  color: var(--c-ink-900);
  background: var(--c-white);
}
.demo code {
  font-family: ui-monospace, Menlo, Consolas, monospace;
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-radius: 6px;
  padding: 1px 6px;
  font-size: 11px;
  color: var(--c-primary-d);
}
.lg-foot {
  height: 44px;
  border-top: 1px solid var(--c-line-soft);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: var(--c-ink-400);
}
/* 窄屏改成上下排列 */
@media (max-width: 1023px) {
  .login {
    flex-direction: column;
    min-height: 0;
  }
  .lg-left {
    width: 100%;
    padding: 32px 24px;
  }
  .brand {
    margin-bottom: 20px;
  }
  .slogan {
    margin-bottom: 20px;
  }
  .lg-right {
    padding: 28px 16px 36px;
  }
  .lg-card {
    padding: 26px 20px 22px;
  }
}
</style>
