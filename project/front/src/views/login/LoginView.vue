<template>
  <main id="main-content" class="login-page">
    <div class="login">
      <!-- 左侧品牌区（原型 01：主标题 + 三条卖点 + 插画占位） -->
      <div class="lg-left">
        <div class="brand">
          <span class="logo">流</span>
          <span>钱塘流物 · 校园旧物捐赠</span>
        </div>
        <h1>把用不上的东西，<br />交到下一位同学手里</h1>
        <p class="slogan">本校毕业季闲置物品捐赠与领取平台</p>

        <div class="feat">
          <span class="no">1</span>
          <div><b>六项填完就能捐</b><span>不填一堆字段，照片会自动压缩</span></div>
        </div>
        <div class="feat">
          <span class="no">2</span>
          <div><b>每件物品都有流转履历</b><span>谁捐的、何时入库、被谁领走，全程可查</span></div>
        </div>
        <div class="feat">
          <span class="no">3</span>
          <div><b>减碳量看得见</b><span>你的每次捐赠都会被折算成 CO₂e 减排</span></div>
        </div>

        <div class="lg-art">
          <div class="ph"><span>插画占位 · 毕业季 · 旧物传递</span></div>
        </div>
      </div>

      <!-- 右侧表单区 -->
      <div class="lg-right">
        <form class="lg-form" novalidate @submit.prevent="submit">
          <h2>登录</h2>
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
          <b>演示账号</b>
          <button type="button" class="demo-row" @click="fill('admin', 'admin123')">
            管理员&nbsp;<code>admin</code> / <code>admin123</code>
          </button>
          <button type="button" class="demo-row" @click="fill('2022010101', '123456')">
            学生&nbsp;&nbsp;<code>2022010101</code> / <code>123456</code>
          </button>
          <button type="button" class="demo-row" @click="fill('2023010202', '123456')">
            学生（无记录）<code>2023010202</code> / <code>123456</code>
          </button>
        </div>
      </div>
    </div>

    <div class="lg-foot">《Web前端开发技术与UI设计》期末大作业 · 第三小组 · 2026</div>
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
/* 本页为用户端手写 CSS（技术约束：用户端不用组件库）；
   颜色与原型 proto.css 保持一致，B 的 tokens.css 落地后统一为变量 */
.login-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #fff;
}
.login {
  flex: 1;
  display: flex;
  min-height: 660px;
}
.lg-left {
  width: 600px;
  flex: none;
  background: #f4f8f4;
  padding: 0 64px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  border-right: 1px solid #edede8;
}
.brand {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 44px;
}
.logo {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background: var(--c-primary);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 600;
}
.lg-left h1 {
  /* 1280 下保持 27px，窄屏自动降到 22px，避免标题把左栏撑破 */
  font-size: clamp(22px, 1.2vw + 12px, 27px);
  line-height: 1.45;
  font-weight: 600;
  margin: 0 0 12px;
  letter-spacing: 0.3px;
  color: #2e2e2c;
}
.slogan {
  color: var(--c-ink-600);
  font-size: 13.5px;
  margin: 0 0 30px;
}
.feat {
  display: flex;
  gap: 10px;
  margin-bottom: 14px;
  align-items: flex-start;
}
.feat .no {
  width: 19px;
  height: 19px;
  border-radius: 50%;
  background: #edf5ef;
  color: #26663f;
  font-size: 10.5px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  margin-top: 1px;
  font-weight: 600;
}
.feat b {
  display: block;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 1px;
}
.feat span {
  font-size: 12px;
  color: var(--c-ink-400);
}
.lg-art {
  margin-top: 26px;
}
.ph {
  height: 150px;
  border-radius: 8px;
  border: 1px solid #e3e3dc;
  background: #f1f1ec;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--c-ink-400);
  font-size: 11px;
  letter-spacing: 1px;
}
.lg-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #fff;
}
.lg-form {
  width: 344px;
}
.lg-form h2 {
  margin: 0 0 6px;
  font-size: 20px;
  font-weight: 600;
}
.lead-t {
  color: var(--c-ink-400);
  font-size: 12.5px;
  margin: 0 0 30px;
}
.field {
  margin-bottom: 20px;
}
.label {
  display: block;
  margin-bottom: 6px;
  font-size: 12.5px;
  color: var(--c-ink-600);
}
.input {
  width: 100%;
  height: 38px;
  padding: 0 11px;
  border: 1px solid #dbdbd4;
  border-radius: 6px;
  background: #fff;
  color: #2e2e2c;
  font-size: 13px;
  font-family: inherit;
}
.input:focus {
  border-color: var(--c-primary);
}

.input:focus-visible {
  outline: 2px solid var(--c-primary);
  outline-offset: 2px;
}
.input.err-b {
  border-color: #c0392b;
}
.pwd-wrap {
  position: relative;
}
.eye {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  border: none;
  background: none;
  color: var(--c-ink-400);
  font-size: 12px;
  cursor: pointer;
  padding: 2px 4px;
}
.err {
  margin-top: 5px;
  font-size: 11.5px;
  color: #c0392b;
}
.forgot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: var(--c-ink-400);
  margin: -4px 0 22px;
}
.btn-login {
  width: 100%;
  height: 40px;
  border: none;
  border-radius: 6px;
  background: var(--c-primary);
  color: #fff;
  font-size: 14px;
  font-family: inherit;
  cursor: pointer;
}
.btn-login:hover:not(:disabled) {
  background: var(--c-primary-d);
}
.btn-login:disabled {
  background: #f4f4ef;
  color: var(--c-ink-300);
  cursor: not-allowed;
}
.demo {
  width: 344px;
  margin-top: 26px;
  background: #fafaf6;
  border: 1px solid #edede8;
  border-radius: 6px;
  padding: 12px 14px;
  font-size: 11.5px;
  color: var(--c-ink-600);
  line-height: 1.9;
}
.demo b {
  color: #2e2e2c;
  font-weight: 600;
}
.demo-row {
  display: block;
  width: 100%;
  text-align: left;
  border: none;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  padding: 0;
}
.demo-row:hover {
  color: #2e2e2c;
}
.demo code {
  font-family: ui-monospace, Menlo, Consolas, monospace;
  background: #fff;
  border: 1px solid #edede8;
  border-radius: 3px;
  padding: 0 4px;
  font-size: 11px;
}
.lg-foot {
  height: 44px;
  border-top: 1px solid #edede8;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11.5px;
  color: var(--c-ink-400);
}
/* 窄屏改成上下排列：品牌信息全部保留，表单在下方完整显示 */
@media (max-width: 1023px) {
  .login {
    flex-direction: column;
    min-height: 0;
  }
  .lg-left {
    width: 100%;
    padding: var(--sp-32) var(--sp-24);
    border-right: none;
    border-bottom: 1px solid #edede8;
  }
  .brand {
    margin-bottom: var(--sp-24);
  }
  .slogan {
    margin-bottom: var(--sp-24);
  }
  .lg-right {
    padding: var(--sp-32) var(--sp-16);
  }
  .lg-form,
  .demo {
    width: min(344px, 100%);
  }
}
</style>
