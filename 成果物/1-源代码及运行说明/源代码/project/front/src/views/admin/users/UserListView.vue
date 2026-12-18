<template>
  <div class="ulist">
    <div class="atabs" role="group" aria-label="用户角色筛选">
      <button
        v-for="t in TABS"
        :key="t.role"
        class="atab"
        :class="{ on: activeRole === t.role }"
        type="button"
        :aria-pressed="activeRole === t.role"
        @click="switchRole(t.role)"
      >
        {{ t.label }} <span class="c">{{ counts[t.role] ?? 0 }}</span>
      </button>
    </div>

    <div class="toolbar">
      <el-input
        v-model="keyword"
        class="search"
        placeholder="搜索学号/账号、姓名或宿舍楼"
        clearable
        @keyup.enter="reload"
        @clear="reload"
      />
      <div class="right">
        <el-button type="primary" @click="openCreateDialog">新增用户</el-button>
      </div>
    </div>

    <div class="card">
      <AsyncState
        :loading="loading && rows.length === 0"
        :error="error"
        :forbidden="errorCode === 1003"
        :empty="!loading && !error && rows.length === 0"
        @retry="fetchList"
      >
        <div class="table-scroll">
          <el-table v-loading="loading" :data="rows" row-key="id" class="tb">
            <el-table-column label="学号 / 账号" prop="studentNo" min-width="130" />
            <el-table-column label="姓名" prop="name" min-width="100" />
            <el-table-column label="角色" width="96">
              <template #default="{ row }">
                <el-tag :type="row.role === 'ADMIN' ? 'warning' : 'success'" size="small">
                  {{ row.role === 'ADMIN' ? '管理员' : '学生' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="宿舍楼" width="110">
              <template #default="{ row }">{{ row.building || '-' }}</template>
            </el-table-column>
            <el-table-column label="联系方式" width="130">
              <template #default="{ row }">{{ row.phone || '-' }}</template>
            </el-table-column>
            <el-table-column label="平台参与（捐 / 约 / 藏）" min-width="170">
              <template #default="{ row }">
                <span class="stats-txt">
                  捐 {{ row.donationCount }} · 约 {{ row.reservationCount }} · 藏
                  {{ row.watchCount }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="注册时间" width="140">
              <template #default="{ row }">{{ fmt(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column label="最近登录" width="140">
              <template #default="{ row }">{{ fmt(row.lastLoginAt) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="120" fixed="right">
              <template #default="{ row }">
                <button
                  v-if="row.role === 'STUDENT'"
                  type="button"
                  class="lk"
                  @click="onResetPassword(row as AdminUserRow)"
                >
                  重置密码
                </button>
                <span v-else class="muted">-</span>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <div v-if="total > size" class="pager">
          <el-pagination
            v-model:current-page="page"
            :page-size="size"
            :total="total"
            layout="total, prev, pager, next"
            @current-change="fetchList"
          />
        </div>

        <template #empty>
          <EmptyState
            title="没有匹配的用户"
            description="换个关键词试试，或点击右上角「新增用户」创建账号。"
          />
        </template>
      </AsyncState>
    </div>

    <el-dialog v-model="createOpen" title="新增用户" width="420px" destroy-on-close>
      <el-form label-position="top">
        <el-form-item label="学号 / 登录账号" required>
          <el-input
            v-model="createForm.studentNo"
            placeholder="例如 2024010101（字母、数字或下划线）"
            maxlength="20"
          />
        </el-form-item>
        <el-form-item label="姓名" required>
          <el-input v-model="createForm.name" placeholder="请输入真实姓名" maxlength="20" />
        </el-form-item>
        <el-form-item label="角色">
          <el-radio-group v-model="createForm.role">
            <el-radio value="STUDENT">学生</el-radio>
            <el-radio value="ADMIN">管理员</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="createForm.role === 'STUDENT'" label="宿舍楼（选填）">
          <el-input v-model="createForm.building" placeholder="例如 钱江湾 12 号楼" maxlength="30" />
        </el-form-item>
        <el-form-item label="联系方式（选填）">
          <el-input v-model="createForm.phone" placeholder="手机号或短号" maxlength="20" />
        </el-form-item>
        <div class="pwd-hint">
          初始默认密码：{{ createForm.role === 'ADMIN' ? 'admin123' : '123456' }}
        </div>
      </el-form>
      <template #footer>
        <el-button @click="createOpen = false">取消</el-button>
        <el-button type="primary" :loading="creating" @click="submitCreate">确认创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import dayjs from 'dayjs'
import {
  ElButton,
  ElDialog,
  ElForm,
  ElFormItem,
  ElInput,
  ElLoadingDirective,
  ElMessage,
  ElMessageBox,
  ElPagination,
  ElRadio,
  ElRadioGroup,
  ElTable,
  ElTableColumn,
  ElTag,
} from 'element-plus'
import AsyncState from '@/components/base/AsyncState.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import { createAdminUser, fetchAdminUsers, resetStudentPassword } from '@/api/admin'
import { BizError, type AdminUserRow } from '@/types'

const vLoading = ElLoadingDirective

type RoleFilter = 'ALL' | 'STUDENT' | 'ADMIN'

const TABS: { role: RoleFilter; label: string }[] = [
  { role: 'ALL', label: '全部用户' },
  { role: 'STUDENT', label: '学生' },
  { role: 'ADMIN', label: '管理员' },
]

const activeRole = ref<RoleFilter>('ALL')
const keyword = ref('')
const page = ref(1)
const size = 10

const loading = ref(false)
const error = ref('')
const errorCode = ref<number | null>(null)
const rows = ref<AdminUserRow[]>([])
const total = ref(0)
const counts = ref<Record<string, number>>({ ALL: 0, STUDENT: 0, ADMIN: 0 })

const createOpen = ref(false)
const creating = ref(false)
const createForm = reactive({
  studentNo: '',
  name: '',
  role: 'STUDENT' as 'STUDENT' | 'ADMIN',
  building: '',
  phone: '',
})

async function fetchList(): Promise<void> {
  loading.value = true
  error.value = ''
  errorCode.value = null
  try {
    const res = await fetchAdminUsers({
      role: activeRole.value,
      keyword: keyword.value.trim() || undefined,
      page: page.value,
      size,
    })
    rows.value = res.list
    total.value = res.total
    counts.value = res.counts
  } catch (e) {
    error.value = e instanceof BizError ? e.message : '加载用户列表失败'
    errorCode.value = e instanceof BizError ? e.code : null
  } finally {
    loading.value = false
  }
}

function switchRole(role: RoleFilter): void {
  if (activeRole.value === role) return
  activeRole.value = role
  page.value = 1
  void fetchList()
}

function reload(): void {
  page.value = 1
  void fetchList()
}

function openCreateDialog(): void {
  createForm.studentNo = ''
  createForm.name = ''
  createForm.role = 'STUDENT'
  createForm.building = ''
  createForm.phone = ''
  createOpen.value = true
}

async function submitCreate(): Promise<void> {
  const studentNo = createForm.studentNo.trim()
  const name = createForm.name.trim()
  if (!studentNo || !name) {
    ElMessage.warning('请填写学号/账号与姓名')
    return
  }
  creating.value = true
  try {
    const res = await createAdminUser({
      studentNo,
      name,
      role: createForm.role,
      building: createForm.building.trim() || undefined,
      phone: createForm.phone.trim() || undefined,
    })
    createOpen.value = false
    ElMessage.success(`创建成功，初始密码为 ${res.initialPassword}`)
    void fetchList()
  } catch (e) {
    ElMessage.error(e instanceof BizError ? e.message : '创建用户失败')
  } finally {
    creating.value = false
  }
}

async function onResetPassword(row: AdminUserRow): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `确认将学生「${row.name}（${row.studentNo}）」的登录密码重置为默认密码 123456 吗？`,
      '重置密码',
      { type: 'warning', confirmButtonText: '确认重置', cancelButtonText: '取消' },
    )
    const res = await resetStudentPassword(row.id)
    ElMessage.success(`已将 ${res.studentNo} 的密码重置为 ${res.defaultPassword}`)
  } catch (e) {
    if (e === 'cancel' || e === 'close') return
    ElMessage.error(e instanceof BizError ? e.message : '重置失败')
  }
}

function fmt(value: string | null): string {
  return value ? dayjs(value).format('YYYY-MM-DD HH:mm') : '-'
}

onMounted(() => {
  void fetchList()
})
</script>

<style scoped>
.atabs {
  display: flex;
  gap: 24px;
  border-bottom: 1px solid var(--c-line);
  margin-bottom: 16px;
}

.atab {
  position: relative;
  padding: 0 2px 10px;
  font-size: 13.5px;
  color: var(--c-ink-600);
}

.atab:hover {
  color: var(--c-ink-800);
}

.atab.on {
  color: var(--c-ink-800);
  font-weight: 600;
}

.atab.on::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  background: var(--c-primary);
}

.atab .c {
  margin-left: 4px;
  padding: 1px 6px;
  border-radius: 99px;
  background: var(--c-bg-soft);
  color: var(--c-ink-400);
  font-size: 11px;
  font-weight: 500;
}

.atab.on .c {
  background: var(--c-primary-s);
  color: var(--c-primary-d);
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.search {
  width: 280px;
}

.toolbar .right {
  margin-left: auto;
}

.card {
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-radius: var(--r-12);
  box-shadow: var(--sh-1);
  overflow: hidden;
}

.table-scroll {
  overflow-x: auto;
}

.tb {
  width: 100%;
}

.stats-txt {
  font-size: 12px;
  color: var(--c-ink-600);
}

.lk {
  color: var(--c-primary);
  font-size: 12.5px;
  cursor: pointer;
}

.lk:hover {
  text-decoration: underline;
}

.muted {
  color: var(--c-ink-300);
  font-size: 12px;
}

.pager {
  display: flex;
  justify-content: flex-end;
  padding: 12px 16px;
  border-top: 1px solid var(--c-line-soft);
}

.pwd-hint {
  font-size: 12px;
  color: var(--c-ink-400);
  margin-top: -4px;
}
</style>
