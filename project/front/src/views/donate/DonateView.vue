<template>
  <SiteHeader />

  <PageContainer>
    <AsyncState :loading="loading" :error="error" @retry="refresh">
      <template #skeleton>
        <div class="sk-wrap" aria-hidden="true">
          <div class="sk-col">
            <div class="sk-line w-30" />
            <div class="sk-line w-60" />
            <div class="sk-box h-40" />
            <div class="sk-pills"><i v-for="n in 6" :key="n" /></div>
            <div class="sk-box h-36" />
            <div class="sk-box h-96" />
          </div>
          <div class="sk-side">
            <div class="sk-box h-120" />
            <div class="sk-box h-120" />
            <div class="sk-box h-80" />
          </div>
        </div>
      </template>

      <template #error="{ message }">
        <ErrorState :message="message" @retry="refresh" />
      </template>

      <div v-if="data" class="wrap">
        <div class="formcol">
          <!-- 驳回原因必须在最上方：用户第一眼要知道"为什么被打回" -->
          <div v-if="isEdit && editStatus === 'REJECTED'" class="reject-banner" role="alert">
            <b>该批次被驳回</b>
            <p>{{ editRejectReason || '管理员未填写具体原因' }}</p>
            <p class="reject-tip">修改后重新提交；原驳回原因会保留在流转履历中。</p>
          </div>
          <div v-else-if="editBlocked" class="block-banner" role="alert">
            该记录当前不是「已驳回」状态，无法修改。
          </div>

          <div class="fcard">
            <h1>{{ isEdit ? '修改后重新提交' : '登记一件闲置' }}</h1>
            <p class="form-sub">
              带 <span class="req">*</span> 为必填。提交后管理员会在 1 个工作日内审核。
            </p>

            <div class="field">
              <label class="label" for="donate-title">物品标题<span class="req">*</span></label>
              <input
                id="donate-title"
                v-model="form.title"
                class="input"
                :class="{ 'is-err': fieldErrors.title }"
                type="text"
                maxlength="40"
                placeholder="例如：高等数学 第七版（上下册）+ 习题册"
                :aria-invalid="!!fieldErrors.title"
                :aria-describedby="fieldErrors.title ? 'donate-title-err' : 'donate-title-hint'"
                @input="clearError('title')"
                @blur="validateField('title')"
              />
              <p v-if="fieldErrors.title" id="donate-title-err" class="err" aria-live="polite">
                {{ fieldErrors.title }}
              </p>
              <p v-else id="donate-title-hint" class="hint">
                写清「是什么 + 规格 + 数量」，领取者才容易搜到
              </p>
            </div>

            <div class="field" :class="{ 'has-err': fieldErrors.categoryId }">
              <span id="donate-category-label" class="label">品类<span class="req">*</span></span>
              <div
                id="donate-category"
                class="chips"
                tabindex="-1"
                role="group"
                aria-labelledby="donate-category-label"
                :aria-describedby="fieldErrors.categoryId ? 'donate-category-err' : undefined"
              >
                <button
                  v-for="category in categories"
                  :key="category.id"
                  type="button"
                  class="chip"
                  :class="{ on: form.categoryId === category.id }"
                  @click="pickCategory(category.id)"
                >
                  {{ category.name }}
                </button>
              </div>
              <p
                v-if="fieldErrors.categoryId"
                id="donate-category-err"
                class="err"
                aria-live="polite"
              >
                {{ fieldErrors.categoryId }}
              </p>
            </div>

            <div class="two">
              <div class="field" :class="{ 'has-err': fieldErrors.condition }">
                <span id="donate-condition-label" class="label"
                  >成色<span class="req">*</span></span
                >
                <div
                  id="donate-condition"
                  class="seg"
                  role="group"
                  aria-labelledby="donate-condition-label"
                  :aria-describedby="fieldErrors.condition ? 'donate-condition-err' : undefined"
                  tabindex="-1"
                >
                  <button
                    v-for="option in CONDITION_OPTIONS"
                    :key="option.value"
                    type="button"
                    :class="{ on: form.condition === option.value }"
                    @click="pickCondition(option.value)"
                  >
                    {{ option.label }}
                  </button>
                </div>
                <p
                  v-if="fieldErrors.condition"
                  id="donate-condition-err"
                  class="err"
                  aria-live="polite"
                >
                  {{ fieldErrors.condition }}
                </p>
                <p v-else class="hint">良好 = 有使用痕迹但功能完好</p>
              </div>

              <div class="field" :class="{ 'has-err': fieldErrors.totalQty }">
                <span id="donate-qty-label" class="label">数量<span class="req">*</span></span>
                <div
                  id="donate-qty"
                  class="stepper"
                  role="group"
                  aria-labelledby="donate-qty-label"
                  :aria-describedby="fieldErrors.totalQty ? 'donate-qty-err' : undefined"
                  tabindex="-1"
                >
                  <button
                    type="button"
                    aria-label="减少数量"
                    :disabled="form.totalQty <= 1"
                    @click="decQty"
                  >
                    −
                  </button>
                  <span class="v">{{ form.totalQty }}</span>
                  <button
                    type="button"
                    aria-label="增加数量"
                    :disabled="form.totalQty >= 20"
                    @click="incQty"
                  >
                    ＋
                  </button>
                </div>
                <p v-if="fieldErrors.totalQty" id="donate-qty-err" class="err" aria-live="polite">
                  {{ fieldErrors.totalQty }}
                </p>
                <p v-else class="hint">同款多件填总数，最多 20 件</p>
              </div>
            </div>

            <div class="field">
              <label class="label" for="donate-station">送达驿站<span class="req">*</span></label>
              <select
                id="donate-station"
                v-model.number="form.stationId"
                class="select"
                :class="{ 'is-err': fieldErrors.stationId }"
                :aria-invalid="!!fieldErrors.stationId"
                :aria-describedby="
                  fieldErrors.stationId ? 'donate-station-err' : 'donate-station-hint'
                "
                @change="clearError('stationId')"
              >
                <option :value="0">请选择驿站</option>
                <option v-for="station in stations" :key="station.id" :value="station.id">
                  {{ station.name }}
                </option>
              </select>
              <p
                v-if="fieldErrors.stationId"
                id="donate-station-err"
                class="err"
                aria-live="polite"
              >
                {{ fieldErrors.stationId }}
              </p>
              <p v-else-if="selectedStation" id="donate-station-hint" class="hint">
                {{ selectedStation.address }} ｜ 营业时间：{{ selectedStation.openHours }}
              </p>
              <p v-else id="donate-station-hint" class="hint">
                请把实物送到该驿站，管理员核对后才会出现在「发现」页
              </p>
            </div>

            <div class="field">
              <label class="label" for="donate-desc">物品描述<span class="req">*</span></label>
              <div class="ta-wrap">
                <textarea
                  id="donate-desc"
                  v-model="form.description"
                  class="textarea"
                  :class="{ 'is-err': fieldErrors.description }"
                  maxlength="200"
                  placeholder="写清使用痕迹、缺失配件、是否可议..."
                  :aria-invalid="!!fieldErrors.description"
                  :aria-describedby="
                    fieldErrors.description ? 'donate-desc-err' : 'donate-desc-hint'
                  "
                  @input="clearError('description')"
                  @blur="validateField('description')"
                />
                <span class="count">{{ form.description.length }} / 200</span>
              </div>
              <p
                id="donate-desc-hint"
                class="hint"
                :class="{ 'is-warn': descriptionTooShort }"
                aria-live="polite"
              >
                至少 10 字。写清使用痕迹、缺失配件，能减少一半的追问
              </p>
              <p v-if="fieldErrors.description" id="donate-desc-err" class="err" aria-live="polite">
                {{ fieldErrors.description }}
              </p>
            </div>

            <div id="donate-images" class="field" tabindex="-1">
              <span class="label"> 物品照片<span class="dim">（建议上传，非必填）</span> </span>
              <div class="up">
                <div v-for="(image, index) in images" :key="image.key" class="thumb">
                  <img :src="image.previewUrl" alt="物品照片预览" />
                  <button
                    type="button"
                    class="remove"
                    :aria-label="`删除第 ${index + 1} 张图片`"
                    @click="removeImage(index)"
                  >
                    ×
                  </button>
                </div>
                <button
                  v-if="images.length < MAX_IMAGE_COUNT"
                  type="button"
                  class="slot"
                  :disabled="compressing"
                  @click="pickFiles"
                >
                  <b>{{ compressing ? '…' : '＋' }}</b>
                  {{ compressing ? '压缩中' : '添加照片' }}
                </button>
              </div>
              <input
                ref="fileInput"
                class="file-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                @change="onFilesChange"
              />
              <p v-if="imageError" class="err">{{ imageError }}</p>
              <p v-else class="hint">最多 6 张。图片会自动压缩到长边 1280 再上传，你不必手动处理</p>
            </div>

            <p v-if="submitError" class="submit-error" role="alert">{{ submitError }}</p>

            <div class="acts">
              <AppButton size="lg" :loading="submitting" :disabled="submitDisabled" @click="submit">
                {{
                  submitting
                    ? uploading
                      ? '上传图片中…'
                      : '提交中…'
                    : isEdit
                      ? '重新提交审核'
                      : '提交审核'
                }}
              </AppButton>
            </div>
          </div>
        </div>

        <aside class="hintcol">
          <div class="sidecard">
            <h3>提交后会发生什么</h3>
            <ol class="steps">
              <li>
                <span class="n">1</span>
                <div>
                  <b>等待审核</b>
                  <p>管理员在 1 个工作日内处理</p>
                </div>
              </li>
              <li>
                <span class="n">2</span>
                <div>
                  <b>送到驿站</b>
                  <p>审核通过后请把实物送达所选驿站</p>
                </div>
              </li>
              <li>
                <span class="n">3</span>
                <div>
                  <b>收货上架</b>
                  <p>管理员核对数量后，物品出现在发现页</p>
                </div>
              </li>
            </ol>
          </div>

          <div class="sidecard">
            <h3>常见的驳回原因</h3>
            <ul class="reasons">
              <li>照片模糊、看不清物品本体</li>
              <li>描述少于 10 字，无法判断状况</li>
              <li>成色标注与实际不符</li>
              <li>属于不接收品类（食品、药品、贴身衣物）</li>
            </ul>
          </div>

          <div class="sidecard sidecard-soft">
            <h3>本季数据</h3>
            <p>
              本学期已流转 <b>{{ summary ? summary.circulatedPieces : '—' }}</b> 件物品，累计减碳
              <b>{{ summary ? summary.co2SavedKg : '—' }}</b> kg。
            </p>
            <p>你的一条登记，会让闲置多一次被使用的机会。</p>
          </div>
        </aside>
      </div>
    </AsyncState>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import PageContainer from '@/components/layout/PageContainer.vue'
import AsyncState from '@/components/base/AsyncState.vue'
import ErrorState from '@/components/base/ErrorState.vue'
import AppButton from '@/components/base/AppButton.vue'
import {
  createItem,
  fetchDiscoverItems,
  fetchItemDetail,
  updateItem,
  uploadImage,
} from '@/api/items'
import { useRequest } from '@/composables/useRequest'
import { useToast } from '@/composables/useToast'
import { compressImage, extensionOf, isSupportedImage, MAX_IMAGE_COUNT } from '@/utils/image'
import { BizError, donateItemSchema, type Condition, type DonateItemInput } from '@/types'

const CONDITION_OPTIONS: { value: Condition; label: string }[] = [
  { value: 'NEW', label: '全新' },
  { value: 'GOOD', label: '良好' },
  { value: 'USABLE', label: '可用' },
]

const route = useRoute()
const router = useRouter()
const { showToast } = useToast()

const editId = Number(route.query.edit)
const isEdit = Number.isInteger(editId) && editId > 0

// 列表接口顺带带回品类、驿站与本季数据：一次请求凑齐表单所需，避免新增字典接口
const { data, loading, error, refresh } = useRequest(async () => {
  const meta = await fetchDiscoverItems({ page: 1, size: 1, onlyAvailable: false })
  const edit = isEdit ? await fetchItemDetail(editId) : null
  return { meta, edit }
})

const categories = computed(() => data.value?.meta.categories ?? [])
const stations = computed(() => data.value?.meta.stations ?? [])
const summary = computed(() => data.value?.meta.summary ?? null)

const form = reactive({
  title: '',
  categoryId: 0,
  condition: 'GOOD' as Condition,
  totalQty: 1,
  stationId: 0,
  description: '',
})

const fieldErrors = reactive<Record<string, string>>({})
const submitError = ref('')
const submitting = ref(false)
const uploading = ref(false)
const editStatus = ref('')
const editRejectReason = ref<string | null>(null)

interface ImageSlot {
  key: string
  previewUrl: string
  fileName?: string
  blob?: Blob
  filename?: string
}

const images = ref<ImageSlot[]>([])
const fileInput = ref<HTMLInputElement | null>(null)
const compressing = ref(false)
const imageError = ref('')

// 只回填一次：重试请求若再次返回详情，不能把用户已经改过的内容覆盖掉
let prefilled = false
watch(
  data,
  (value) => {
    const edit = value?.edit
    if (!edit || prefilled) return
    prefilled = true
    editStatus.value = edit.status
    editRejectReason.value = edit.rejectReason
    form.title = edit.title
    form.categoryId = edit.category.id
    form.condition = edit.condition
    form.totalQty = edit.totalQty
    form.stationId = edit.station.id
    form.description = edit.description
    images.value = edit.images.map((name, index) => ({
      key: `existing-${index}`,
      previewUrl: `/uploads/${name}`,
      fileName: name,
    }))
  },
  { immediate: true },
)

const selectedStation = computed(
  () => stations.value.find((station) => station.id === form.stationId) ?? null,
)
const descriptionTooShort = computed(() => {
  const length = form.description.trim().length
  return length > 0 && length < 10
})
const editBlocked = computed(
  () => isEdit && editStatus.value !== '' && editStatus.value !== 'REJECTED',
)

// 空描述允许点提交，一次展示全部必填项错误；已输入但不足 10 字时禁用，
// 避免用户以为 5 个字也能提交
const submitDisabled = computed(() => {
  const length = form.description.trim().length
  return submitting.value || compressing.value || (length > 0 && length < 10) || editBlocked.value
})

const FIELD_ORDER = [
  'title',
  'categoryId',
  'condition',
  'totalQty',
  'stationId',
  'description',
  'images',
] as const

const FIELD_IDS: Record<string, string> = {
  title: 'donate-title',
  categoryId: 'donate-category',
  condition: 'donate-condition',
  totalQty: 'donate-qty',
  stationId: 'donate-station',
  description: 'donate-desc',
  images: 'donate-images',
}

/** 校验失败后把视口和焦点带到第一个出错字段，键盘/读屏用户不用自己找 */
async function focusField(field: string): Promise<void> {
  await nextTick()
  const el = document.getElementById(FIELD_IDS[field] ?? '')
  if (!el) return
  el.scrollIntoView({ block: 'center' })
  el.focus({ preventScroll: true })
}

function clearError(field: string): void {
  delete fieldErrors[field]
}

function validateField(field: 'title' | 'description'): void {
  const parsed = donateItemSchema.safeParse({ ...form, images: [] })
  if (parsed.success) {
    clearError(field)
    return
  }
  const issue = parsed.error.issues.find((item) => item.path[0] === field)
  if (issue) fieldErrors[field] = issue.message
  else clearError(field)
}

/** 用同一份 zod schema 收集全部字段错误，返回第一个出错字段（无错则 null） */
function validateAll(): string | null {
  for (const key of Object.keys(fieldErrors)) delete fieldErrors[key]
  const parsed = donateItemSchema.safeParse({ ...form, images: [] })
  if (parsed.success) return null
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] ?? '')
    if (key && !fieldErrors[key]) fieldErrors[key] = issue.message
  }
  return FIELD_ORDER.find((field) => fieldErrors[field]) ?? null
}

function pickCategory(id: number): void {
  form.categoryId = id
  clearError('categoryId')
}

function pickCondition(value: Condition): void {
  form.condition = value
  clearError('condition')
}

function incQty(): void {
  if (form.totalQty < 20) form.totalQty += 1
}

function decQty(): void {
  if (form.totalQty > 1) form.totalQty -= 1
}

function pickFiles(): void {
  fileInput.value?.click()
}

async function onFilesChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  // 清空 value：同一张图删掉后还能再次选择
  input.value = ''
  if (!files.length) return

  imageError.value = ''
  const room = MAX_IMAGE_COUNT - images.value.length
  if (room <= 0) {
    imageError.value = '最多上传 6 张图片'
    return
  }

  const picked = files.slice(0, room)
  if (picked.some((file) => !isSupportedImage(file))) {
    imageError.value = '仅支持 JPG / PNG / WebP 图片'
    return
  }

  compressing.value = true
  try {
    for (const file of picked) {
      const blob = await compressImage(file)
      images.value.push({
        key: `new-${Date.now()}-${images.value.length}`,
        previewUrl: URL.createObjectURL(blob),
        blob,
        filename: `donate-${Date.now()}.${extensionOf(blob)}`,
      })
    }
    if (files.length > room) imageError.value = `最多上传 6 张，已保留前 ${room} 张`
  } catch (e) {
    imageError.value = e instanceof Error ? e.message : '图片处理失败，请换一张试试'
  } finally {
    compressing.value = false
  }
}

function removeImage(index: number): void {
  const [removed] = images.value.splice(index, 1)
  if (removed?.blob) URL.revokeObjectURL(removed.previewUrl)
  imageError.value = ''
}

onBeforeUnmount(() => {
  for (const image of images.value) {
    if (image.blob) URL.revokeObjectURL(image.previewUrl)
  }
})

/** 新图先上传换成文件名；已上传过的直接复用，失败重试不会重复占用磁盘 */
async function uploadPendingImages(): Promise<string[]> {
  const names: string[] = []
  for (const image of images.value) {
    if (image.fileName) {
      names.push(image.fileName)
      continue
    }
    if (!image.blob) continue
    uploading.value = true
    const result = await uploadImage(image.blob, image.filename ?? 'donate.webp')
    image.fileName = result.fileName
    names.push(result.fileName)
  }
  uploading.value = false
  return names
}

async function submit(): Promise<void> {
  if (submitDisabled.value) return
  submitError.value = ''
  const firstError = validateAll()
  if (firstError) {
    void focusField(firstError)
    return
  }

  submitting.value = true
  try {
    const imageNames = await uploadPendingImages()
    const payload: DonateItemInput = {
      title: form.title.trim(),
      categoryId: form.categoryId,
      condition: form.condition,
      totalQty: form.totalQty,
      stationId: form.stationId,
      description: form.description.trim(),
      images: imageNames,
    }
    const result = isEdit ? await updateItem(editId, payload) : await createItem(payload)

    // 跳转后仍需看到"送到哪、什么时候送"，所以用全局 toast 而不是页面内提示
    showToast(
      isEdit ? '已重新提交，等待审核' : '提交成功，等待审核',
      'success',
      `请将实物送至「${selectedStation.value?.name ?? '所选驿站'}」，营业时间 ${selectedStation.value?.openHours ?? '以驿站公告为准'}。`,
    )
    await router.push({ path: '/my/records', query: { highlight: String(result.id) } })
  } catch (e) {
    // 服务端 1001 带字段名：把文案落回对应输入框并聚焦，而不是只弹一个 toast
    if (e instanceof BizError && e.code === 1001 && e.field) {
      fieldErrors[e.field] = e.message
      submitError.value = ''
      void focusField(e.field)
    } else {
      // 失败保留全部表单内容，用户改完或重试都能继续
      submitError.value = e instanceof BizError ? e.message : '网络异常，请检查连接后重试'
    }
  } finally {
    submitting.value = false
    uploading.value = false
  }
}
</script>

<style scoped>
.wrap {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-24);
}

.formcol {
  flex: 1;
  min-width: 0;
}

.hintcol {
  width: 340px;
  flex: none;
}

.reject-banner {
  background: var(--c-danger-s);
  border: 1px solid var(--c-danger);
  border-radius: var(--r-8);
  padding: var(--sp-12) var(--sp-16);
  margin-bottom: var(--sp-16);
}

.reject-banner b {
  color: var(--c-danger);
  font-size: var(--fs-14);
}

.reject-banner p {
  margin-top: var(--sp-4);
  color: var(--c-ink-800);
  font-size: var(--fs-14);
}

.reject-banner .reject-tip {
  color: var(--c-ink-400);
  font-size: var(--fs-12);
}

.block-banner {
  background: var(--c-warning-s);
  border: 1px solid var(--c-warning);
  border-radius: var(--r-8);
  padding: var(--sp-12) var(--sp-16);
  margin-bottom: var(--sp-16);
  color: var(--c-warning-d);
  font-size: var(--fs-14);
}

.fcard {
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-radius: var(--r-12);
  box-shadow: var(--sh-1);
  padding: 28px;
}

.fcard h1 {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.02em;
  margin-bottom: var(--sp-4);
}

.form-sub {
  color: var(--c-ink-400);
  font-size: var(--fs-12);
  margin-bottom: var(--sp-24);
}

.req {
  color: var(--c-danger);
  margin-left: 2px;
}

.field {
  margin-bottom: var(--sp-16);
}

.label {
  display: block;
  font-size: var(--fs-14);
  color: var(--c-ink-600);
  margin-bottom: var(--sp-8);
}

.dim {
  color: var(--c-ink-300);
  font-weight: 400;
}

.input,
.select,
.textarea {
  width: 100%;
  border: 1px solid var(--c-line);
  border-radius: 10px;
  background: var(--c-bg-soft);
  color: var(--c-ink-900);
  font-size: var(--fs-14);
  transition:
    border-color var(--dur-fast) var(--dur-ease),
    background-color var(--dur-fast) var(--dur-ease),
    box-shadow var(--dur-fast) var(--dur-ease);
}

.input {
  height: 42px;
  padding: 0 14px;
}

.select {
  height: 42px;
  padding: 0 10px;
}

.textarea {
  height: 104px;
  padding: 10px 14px var(--sp-24);
  resize: vertical;
  line-height: 1.7;
}

.input:focus,
.select:focus,
.textarea:focus {
  outline: none;
  background: var(--c-white);
  border-color: var(--c-primary);
  box-shadow: var(--focus-ring);
}

.input.is-err,
.select.is-err,
.textarea.is-err {
  border-color: var(--c-danger);
}

/* 非输入框类字段（品类/成色/数量）用红色描边 + 红色标签表达出错 */
.field.has-err .label {
  color: var(--c-danger);
}

.field.has-err .chips,
.field.has-err .seg,
.field.has-err .stepper {
  outline: 1px dashed var(--c-danger);
  outline-offset: 4px;
  border-radius: var(--r-8);
}

.hint {
  margin-top: var(--sp-4);
  color: var(--c-ink-400);
  font-size: var(--fs-12);
}

.hint.is-warn {
  color: var(--c-danger);
}

.err {
  margin-top: var(--sp-4);
  color: var(--c-danger);
  font-size: var(--fs-12);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-8);
}

.chip {
  height: 30px;
  padding: 0 var(--sp-12);
  border: 1px solid var(--c-line);
  border-radius: var(--r-pill);
  background: var(--c-white);
  color: var(--c-ink-600);
  font-size: var(--fs-12);
  transition:
    background-color var(--dur-fast) var(--dur-ease),
    border-color var(--dur-fast) var(--dur-ease),
    color var(--dur-fast) var(--dur-ease);
}

.chip:hover {
  border-color: var(--c-primary);
  color: var(--c-primary);
}

.chip.on {
  background: var(--c-primary);
  border-color: var(--c-primary);
  color: var(--c-white);
  font-weight: 500;
}

.two {
  display: flex;
  gap: var(--sp-16);
}

.two > .field {
  flex: 1;
  min-width: 0;
}

.seg {
  display: inline-flex;
  height: 34px;
  border: 1px solid var(--c-line);
  border-radius: var(--r-8);
  overflow: hidden;
}

.seg button {
  padding: 0 var(--sp-16);
  border-right: 1px solid var(--c-line);
  background: var(--c-white);
  color: var(--c-ink-600);
  font-size: var(--fs-12);
}

.seg button:last-child {
  border-right: none;
}

.seg button.on {
  background: var(--c-primary-s);
  color: var(--c-primary-d);
  font-weight: 600;
}

.stepper {
  display: inline-flex;
  align-items: center;
  height: 34px;
  border: 1px solid var(--c-line);
  border-radius: var(--r-8);
  overflow: hidden;
  background: var(--c-white);
}

.stepper button {
  width: 34px;
  height: 100%;
  background: var(--c-bg-soft);
  color: var(--c-ink-600);
  font-size: var(--fs-14);
}

.stepper button:disabled {
  color: var(--c-ink-200);
  cursor: not-allowed;
}

.stepper .v {
  width: 54px;
  text-align: center;
  font-size: var(--fs-14);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.ta-wrap {
  position: relative;
}

.count {
  position: absolute;
  right: var(--sp-12);
  bottom: var(--sp-8);
  padding-left: var(--sp-8);
  background: var(--c-white);
  color: var(--c-ink-300);
  font-size: var(--fs-12);
  font-variant-numeric: tabular-nums;
}

.up {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.thumb {
  position: relative;
  width: 96px;
  height: 96px;
  border: 1px solid var(--c-line);
  border-radius: var(--r-8);
  overflow: hidden;
}

.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.remove {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 18px;
  height: 18px;
  border-radius: var(--r-pill);
  background: rgba(0, 0, 0, 0.45);
  color: var(--c-white);
  font-size: 10px;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.slot {
  width: 96px;
  height: 96px;
  border: 1px dashed var(--c-line);
  border-radius: var(--r-8);
  background: var(--c-bg-soft);
  color: var(--c-ink-400);
  font-size: 11px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
}

.slot b {
  font-size: var(--fs-16);
  font-weight: 400;
  line-height: 1;
}

.slot:disabled {
  color: var(--c-ink-200);
  cursor: wait;
}

.file-input {
  display: none;
}

.submit-error {
  margin-top: var(--sp-12);
  color: var(--c-danger);
  font-size: var(--fs-12);
}

.acts {
  display: flex;
  justify-content: flex-end;
  margin-top: var(--sp-24);
  padding-top: var(--sp-16);
  border-top: 1px solid var(--c-line-soft);
}

.sidecard {
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-radius: var(--r-12);
  box-shadow: var(--sh-1);
  padding: 18px;
  margin-bottom: var(--sp-16);
}

.sidecard h3 {
  font-size: var(--fs-14);
  font-weight: 600;
  margin-bottom: var(--sp-8);
}

.sidecard-soft {
  background: var(--c-bg-soft);
}

.steps {
  display: flex;
  flex-direction: column;
  gap: var(--sp-8);
  font-size: var(--fs-12);
  color: var(--c-ink-600);
}

.steps li {
  display: flex;
  gap: var(--sp-8);
  align-items: flex-start;
}

.steps .n {
  width: 18px;
  height: 18px;
  flex: none;
  margin-top: 1px;
  border-radius: var(--r-pill);
  background: var(--c-primary-s);
  color: var(--c-primary-d);
  font-size: 10px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
}

.steps p {
  color: var(--c-ink-400);
  line-height: 1.7;
}

.reasons {
  list-style: disc;
  padding-left: var(--sp-16);
  font-size: var(--fs-12);
  color: var(--c-ink-600);
  line-height: 1.95;
}

.sidecard-soft p {
  font-size: var(--fs-12);
  color: var(--c-ink-600);
  line-height: 1.9;
}

.sidecard-soft b {
  color: var(--c-ink-800);
}

.sk-wrap {
  display: flex;
  gap: var(--sp-24);
}

.sk-col {
  flex: 1;
  min-width: 0;
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-radius: var(--r-8);
  padding: var(--sp-24);
}

.sk-side {
  width: 340px;
  flex: none;
}

.sk-line,
.sk-box,
.sk-pills i {
  background: var(--c-ink-100);
  border-radius: var(--r-4);
  animation: sk-pulse calc(var(--dur-slow) * 3) ease-in-out infinite;
}

.sk-line {
  height: 14px;
  margin-bottom: var(--sp-12);
}

.w-30 {
  width: 30%;
}

.w-60 {
  width: 60%;
}

.sk-box {
  margin-bottom: var(--sp-16);
}

.h-36 {
  height: 36px;
}

.h-40 {
  height: 40px;
}

.h-80 {
  height: 80px;
}

.h-96 {
  height: 96px;
}

.h-120 {
  height: 120px;
}

.sk-pills {
  display: flex;
  gap: var(--sp-8);
  margin-bottom: var(--sp-16);
}

.sk-pills i {
  width: 72px;
  height: 28px;
  border-radius: var(--r-pill);
}

@keyframes sk-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.55;
  }
}

@media (max-width: 1000px) {
  .wrap,
  .sk-wrap {
    flex-direction: column;
  }

  .hintcol,
  .sk-side {
    width: 100%;
  }

  .two {
    flex-direction: column;
  }
}
</style>
