<template>
  <div class="dash">
    <!-- 页面级四态：加载中 / 加载失败交给 AsyncState，区块级空态在各自卡片内处理 -->
    <AsyncState :loading="loading" :error="error" :forbidden="errorCode === 1003" @retry="refresh">
      <template #skeleton>
        <div>
          <div class="sk-kpis">
            <div v-for="n in 4" :key="n" class="sk-block sk-kpi" />
          </div>
          <div class="grid2">
            <div class="sk-block sk-card" />
            <div class="sk-block sk-card" />
          </div>
          <div class="grid2">
            <div class="sk-block sk-card" />
            <div class="sk-block sk-card" />
          </div>
        </div>
      </template>

      <template v-if="data">
        <!-- 时间范围固定「本季度」：本期不做自定义区间选择器 -->
        <div class="dash-hd">
          <span class="range-pill">本季度</span>
          <span>{{ data.rangeLabel }} · 数据截至 {{ generatedText }}</span>
        </div>

        <!-- ① KPI 四卡（碳减排卡带「估算」标注与口径弹窗） -->
        <div class="kpis">
          <div class="kpi">
            <div class="kpi-lb">在架批次</div>
            <div class="kpi-vv">{{ data.kpi.onShelfBatches }}<small>批</small></div>
            <div class="kpi-df" :class="deltaClass(data.kpi.onShelfBatchesDelta)">
              较上季 <b>{{ onShelfDeltaText }}</b>
            </div>
          </div>

          <div class="kpi">
            <div class="kpi-lb">本季核销</div>
            <div class="kpi-vv">{{ data.kpi.quarterCollected }}<small>件</small></div>
            <div class="kpi-df" :class="deltaClass(data.kpi.quarterCollectedDeltaPct)">
              较上季 <b>{{ collectedDeltaText }}</b>
            </div>
          </div>

          <div class="kpi">
            <div class="kpi-lb">碳减排累计</div>
            <div class="kpi-vv">
              {{ carbonText }}<small>kg CO₂e</small>
              <button type="button" class="est" @click="carbonOpen = true">估算</button>
            </div>
            <div class="kpi-df">
              <button type="button" class="kpi-link" @click="carbonOpen = true">计算口径</button>
              <span> · 较上季 {{ carbonDeltaText }}</span>
            </div>
          </div>

          <div class="kpi">
            <div class="kpi-lb">平均在架天数</div>
            <div class="kpi-vv">{{ data.kpi.avgShelfDays }}<small>天</small></div>
            <div class="kpi-df" :class="deltaClass(data.kpi.avgShelfDaysDelta)">
              较上季 <b>{{ avgDeltaText }}</b>
            </div>
          </div>
        </div>

        <!-- ② 品类分布（环图）+ 月度流转量（柱状图） -->
        <div class="grid2">
          <section class="card">
            <header class="card-hd">
              <h3>品类分布</h3>
              <span class="hd-sub">按已核销件数</span>
            </header>
            <div class="card-bd">
              <div v-if="!data.categoryDistribution.length" class="chart-empty">
                <b>本季度还没有核销记录</b>
                <span>有物品完成核销后，这里会按品类展示件数占比</span>
              </div>
              <div v-else class="donut-wrap">
                <!-- 环图用 conic-gradient：颜色与图例来自同一个数组，顺序天然一致 -->
                <div
                  class="donut"
                  :style="{ background: donutBg }"
                  role="img"
                  :aria-label="donutLabel"
                >
                  <span class="donut-ctr">
                    <b>{{ data.collectedTotal }}</b>
                    <i>件已核销</i>
                  </span>
                </div>
                <ul class="legend">
                  <li v-for="c in data.categoryDistribution" :key="c.name">
                    <i class="sw" :style="{ background: c.color }" aria-hidden="true" />
                    <span class="nm">{{ c.name }}</span>
                    <span class="pc">{{ c.count }} · {{ c.percent }}%</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          <section class="card">
            <header class="card-hd">
              <h3>月度流转量</h3>
              <span class="hd-sub">近 6 个月核销件数</span>
            </header>
            <div class="card-bd">
              <div v-if="flowEmpty" class="chart-empty">
                <b>近 6 个月还没有核销记录</b>
                <span>完成核销后，柱状图会按月展示流转量</span>
              </div>
              <div
                v-show="!flowEmpty"
                ref="barEl"
                class="bar-chart"
                role="img"
                :aria-label="barLabel"
              />
            </div>
          </section>
        </div>

        <!-- ③ 转化漏斗 + 滞销物品 -->
        <div class="grid2">
          <section class="card">
            <header class="card-hd">
              <h3>转化漏斗</h3>
              <span class="hd-sub">本季度 · 按批次</span>
            </header>
            <div class="card-bd">
              <div v-if="funnelEmpty" class="chart-empty">
                <b>本季度还没有提交记录</b>
                <span>有捐赠提交后，这里会展示各环节的转化情况</span>
              </div>
              <div v-else class="funnel">
                <div v-for="(s, i) in data.funnel" :key="s.key" class="f">
                  <div class="f-lbl">
                    <span>{{ s.label }}</span>
                    <span>{{ s.value }} 批次 · {{ s.percent }}%</span>
                  </div>
                  <div class="f-track">
                    <div class="f-bar" :class="`lv${i}`" :style="{ width: s.percent + '%' }" />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section class="card">
            <header class="card-hd">
              <h3>滞销物品</h3>
              <span class="hd-sub">在架超 30 天且未被领取</span>
            </header>
            <div class="table-scroll">
              <el-table
                :data="data.staleItems"
                class="stale-tb"
                size="small"
                empty-text="暂无滞销物品，在架批次均在 30 天内"
              >
                <el-table-column label="物品" min-width="200">
                  <template #default="{ row }">
                    <span class="stale-title">{{ (row as StaleItem).title }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="品类" width="112">
                  <template #default="{ row }">
                    <span class="cat-tag">{{ (row as StaleItem).categoryName }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="余量" width="72">
                  <template #default="{ row }">{{ (row as StaleItem).available }} 件</template>
                </el-table-column>
                <el-table-column label="在架天数" width="92">
                  <template #default="{ row }">
                    <span class="days-bad">{{ (row as StaleItem).days }} 天</span>
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="72">
                  <template #default="{ row }">
                    <a
                      class="op"
                      role="button"
                      tabindex="0"
                      @click="offline(row as StaleItem)"
                      @keydown.enter="offline(row as StaleItem)"
                      >下架</a
                    >
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </section>
        </div>
      </template>
    </AsyncState>

    <!-- 碳减排口径弹窗：附录 10 的计算式、系数表与声明 -->
    <el-dialog v-model="carbonOpen" title="碳减排估算口径" width="min(560px, 92vw)" append-to-body>
      <div class="carbon">
        <p class="carbon-lb">计算式</p>
        <p class="formula">
          碳减排量(kgCO₂e) = Σ ( 品类单件估重(kg) × 品类单位碳因子(kgCO₂e/kg) × 已核销数量 )
        </p>
        <p class="carbon-cur">
          当前累计：<b>{{ carbonText }}</b> kg CO₂e（估算值）
        </p>

        <p class="carbon-lb">系数表</p>
        <div class="table-scroll">
          <table class="factor-tb">
            <thead>
              <tr>
                <th scope="col">品类</th>
                <th scope="col">单件估重</th>
                <th scope="col">单位碳因子</th>
                <th scope="col">单件减排量</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="f in data?.carbonFactors ?? []" :key="f.name">
                <td>{{ f.name }}</td>
                <td>{{ f.weightPerUnitKg }} kg</td>
                <td>{{ f.co2FactorPerKg }}</td>
                <td>{{ f.unitCo2Kg }} kgCO₂e</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p class="declare">
          以上系数取自公开文献的量级估算，<b>仅用于公益可视化，不构成碳核算</b>。平台数据为自建演示数据。
        </p>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import dayjs from 'dayjs'
import { ElDialog, ElMessageBox, ElTable, ElTableColumn } from 'element-plus'
// 按需引入 ECharts：柱状图只需 bar + 直角坐标系 + tooltip，避免整包进入后台分包
import * as echarts from 'echarts/core'
import type { EChartsCoreOption } from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import AsyncState from '@/components/base/AsyncState.vue'
import { useRequest } from '@/composables/useRequest'
import { showToast } from '@/composables/useToast'
import { fetchDashboard, offlineItem } from '@/api/admin'
import { BizError, type DashboardData, type StaleItem } from '@/types'

echarts.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer])

const { data, loading, error, errorCode, refresh } = useRequest<DashboardData>(() =>
  fetchDashboard('quarter'),
)

// ---- 展示格式化：只做格式化，聚合与占比全部来自服务端 ----

const carbonOpen = ref(false)

const generatedText = computed(() =>
  data.value ? dayjs(data.value.generatedAt).format('MM-DD HH:mm') : '',
)

function decimal(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}

const carbonText = computed(() => (data.value ? decimal(data.value.carbonTotal) : '0'))

/** 正数绿色、负数红色、0 或缺失不着色（与原型 08 的 KPI 脚注一致） */
function deltaClass(n: number | null): string {
  if (n === null || n === 0) return ''
  return n > 0 ? 'up' : 'down'
}

function signed(n: number, unit: string): string {
  return n > 0 ? `+${n} ${unit}` : `${n} ${unit}`
}

const onShelfDeltaText = computed(() => {
  const d = data.value?.kpi.onShelfBatchesDelta ?? 0
  return d === 0 ? '持平' : signed(d, '批')
})

const collectedDeltaText = computed(() => {
  const p = data.value?.kpi.quarterCollectedDeltaPct ?? null
  return p === null ? '—' : p > 0 ? `+${p}%` : `${p}%`
})

const avgDeltaText = computed(() => {
  const d = data.value?.kpi.avgShelfDaysDelta ?? null
  if (d === null) return '—'
  if (d === 0) return '持平'
  return d > 0 ? `+${decimal(d)} 天` : `-${decimal(Math.abs(d))} 天`
})

const carbonDeltaText = computed(() => {
  const p = data.value?.carbonDeltaPct ?? null
  return p === null ? '—' : p > 0 ? `+${p}%` : `${p}%`
})

// ---- 环图 ----

const donutBg = computed(() => {
  const items = data.value?.categoryDistribution ?? []
  let cursor = 0
  const stops = items.map((c) => {
    const from = cursor
    cursor += c.percent
    return `${c.color} ${from}% ${cursor}%`
  })
  // 最后一段收到 100%，避免服务端取整后出现 0.1% 的缝隙
  return `conic-gradient(${stops.join(', ')})`
})

const donutLabel = computed(() => {
  const items = data.value?.categoryDistribution ?? []
  return `品类分布：${items.map((c) => `${c.name} ${c.count} 件 ${c.percent}%`).join('，')}`
})

// ---- 柱状图（ECharts） ----

const barEl = ref<HTMLDivElement | null>(null)
const chart = shallowRef<echarts.ECharts | null>(null)

const flowEmpty = computed(() => (data.value?.monthlyFlow ?? []).every((p) => p.count === 0))

const funnelEmpty = computed(() => (data.value?.funnel[0]?.value ?? 0) === 0)

const barLabel = computed(() => {
  const points = data.value?.monthlyFlow ?? []
  return `月度流转量：${points.map((p) => `${p.month} ${p.count} 件`).join('，')}`
})

function renderBar(): void {
  const el = barEl.value
  if (!el || !data.value || flowEmpty.value) {
    chart.value?.dispose()
    chart.value = null
    return
  }
  if (!chart.value || chart.value.isDisposed()) {
    chart.value = echarts.init(el)
  }
  const points = data.value.monthlyFlow
  const option: EChartsCoreOption = {
    // 配色取自 tokens.css：--c-primary / --c-line-soft / --c-ink-400
    grid: { left: 34, right: 10, top: 16, bottom: 26 },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: '{b}<br/>核销 {c} 件',
    },
    xAxis: {
      type: 'category',
      data: points.map((p) => p.month),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#DBDBD4' } },
      axisLabel: { color: '#9C9C95', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      splitLine: { lineStyle: { color: '#EDEDE8' } },
      axisLabel: { color: '#B8B8B0', fontSize: 10 },
    },
    series: [
      {
        type: 'bar',
        data: points.map((p) => p.count),
        barMaxWidth: 34,
        itemStyle: { color: '#2F7D4F', borderRadius: [3, 3, 0, 0] },
        emphasis: { itemStyle: { color: '#26663F' } },
      },
    ],
    animationDuration: 400,
  }
  chart.value.setOption(option, true)
}

function onResize(): void {
  chart.value?.resize()
}

watch(data, () => {
  void nextTick(renderBar)
})

onMounted(() => {
  window.addEventListener('resize', onResize)
  void nextTick(renderBar)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  chart.value?.dispose()
  chart.value = null
})

// ---- 滞销下架：复用 S3-09 的下架接口，成功后刷新看板 ----

async function offline(row: StaleItem): Promise<void> {
  try {
    await ElMessageBox.confirm(`确认下架「${row.title}」？下架后将不再公开展示。`, '下架确认', {
      confirmButtonText: '确认下架',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return // 用户取消
  }
  try {
    await offlineItem(row.id)
    showToast('已下架', 'success', '看板已刷新。')
    await refresh()
  } catch (e) {
    // 3006：存在未核销预约 → 弹出后端给出的具体原因，而不是笼统的"操作失败"
    if (e instanceof BizError) {
      ElMessageBox.alert(e.message, '无法下架', { confirmButtonText: '知道了', type: 'warning' })
    } else {
      showToast('操作失败', 'error', '请稍后重试。')
    }
  }
}
</script>

<style scoped>
.dash {
  min-width: 0;
}

/* ---------- 页头 ---------- */
.dash-hd {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-8);
  margin-bottom: var(--sp-16);
  font-size: var(--fs-12);
  color: var(--c-ink-400);
}

.range-pill {
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-radius: var(--r-4);
  padding: 1px 10px;
  color: var(--c-ink-600);
}

/* ---------- KPI ---------- */
.kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--sp-16);
  margin-bottom: var(--sp-16);
}

.kpi {
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-radius: var(--r-12);
  box-shadow: var(--sh-1);
  padding: 16px 18px;
  min-width: 0;
}

.kpi-lb {
  display: flex;
  align-items: center;
  gap: var(--sp-8);
  font-size: 11.5px;
  color: var(--c-ink-400);
  margin-bottom: 7px;
}

.kpi-vv {
  font-size: 26px;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: 0.5px;
  font-variant-numeric: tabular-nums;
}

.kpi-vv small {
  font-size: var(--fs-12);
  font-weight: 400;
  color: var(--c-ink-400);
  margin-left: 3px;
}

/* 「估算」标注：紧贴数字，点击弹出计算口径 */
.est {
  margin-left: var(--sp-8);
  vertical-align: 4px;
  font-size: 10.5px;
  line-height: 1;
  padding: 3px 6px;
  border-radius: var(--r-pill);
  background: var(--c-warning-s);
  color: var(--c-warning-d);
  border: 1px solid rgba(201, 138, 27, 0.35);
}

.est:hover {
  background: #f8e8c9;
}

.kpi-df {
  font-size: 11.5px;
  margin-top: 6px;
  color: var(--c-ink-400);
}

.kpi-df b {
  font-weight: 600;
  color: var(--c-ink-500);
}

.kpi-df.up b {
  color: var(--c-primary);
}

.kpi-df.down b {
  color: var(--c-danger);
}

.kpi-link {
  color: var(--c-primary);
  font-size: 11.5px;
  text-decoration: underline;
}

/* ---------- 两列栅格：<1024 降为单列，避免图表横向溢出 ---------- */
.grid2 {
  display: grid;
  grid-template-columns: 440px minmax(0, 1fr);
  gap: var(--sp-16);
  margin-bottom: var(--sp-16);
}

.grid2 > * {
  min-width: 0;
}

@media (max-width: 1279px) {
  .grid2 {
    grid-template-columns: 372px minmax(0, 1fr);
  }
}

@media (max-width: 1023px) {
  .grid2 {
    grid-template-columns: minmax(0, 1fr);
  }

  .kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* ---------- 卡片 ---------- */
.card {
  background: var(--c-white);
  border: 1px solid var(--c-line);
  border-radius: var(--r-12);
  box-shadow: var(--sh-1);
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.card-hd {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--sp-8);
  padding: 13px 18px;
  border-bottom: 1px solid var(--c-line-soft);
}

.card-hd h3 {
  font-size: 13.5px;
  font-weight: 600;
}

.hd-sub {
  font-size: 11px;
  color: var(--c-ink-400);
}

.card-bd {
  padding: var(--sp-16) 18px;
  min-width: 0;
}

/* ---------- 环图 + 图例 ---------- */
.donut-wrap {
  display: flex;
  align-items: center;
  gap: 22px;
  flex-wrap: wrap;
}

.donut {
  position: relative;
  /* 窄屏随卡片收缩，宽屏保持 148px，不写第二套尺寸 */
  width: min(148px, 100%);
  aspect-ratio: 1;
  border-radius: 50%;
  flex: none;
}

/* 内圈用白底遮出环形，圆心显示服务端返回的合计件数 */
.donut::after {
  content: '';
  position: absolute;
  inset: 24%;
  background: var(--c-white);
  border-radius: 50%;
}

.donut-ctr {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.donut-ctr b {
  font-size: var(--fs-24);
  font-weight: 600;
  letter-spacing: 0.5px;
  font-variant-numeric: tabular-nums;
}

.donut-ctr i {
  font-style: normal;
  font-size: 11px;
  color: var(--c-ink-400);
  margin-top: 2px;
}

.legend {
  flex: 1;
  min-width: 140px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: var(--fs-12);
}

.legend li {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.legend .sw {
  width: 9px;
  height: 9px;
  border-radius: 2px;
  flex: none;
}

.legend .nm {
  color: var(--c-ink-600);
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.legend .pc {
  flex: none;
  font-size: 11.5px;
  color: var(--c-ink-400);
  font-variant-numeric: tabular-nums;
}

/* ---------- 柱状图 ---------- */
.bar-chart {
  width: 100%;
  height: 232px;
}

/* ---------- 空态：不渲染空白画布 ---------- */
.chart-empty {
  min-height: 200px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  text-align: center;
  padding: var(--sp-24);
  background: var(--c-bg-soft);
  border: 1px dashed var(--c-line);
  border-radius: var(--r-8);
  color: var(--c-ink-400);
  font-size: var(--fs-12);
}

.chart-empty b {
  font-size: 13px;
  font-weight: 500;
  color: var(--c-ink-600);
}

/* ---------- 漏斗 ---------- */
.funnel {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.f-lbl {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--sp-8);
  margin-bottom: 5px;
  font-size: var(--fs-12);
  color: var(--c-ink-600);
}

.f-lbl span:last-child {
  font-size: 11.5px;
  color: var(--c-ink-400);
  font-variant-numeric: tabular-nums;
}

.f-track {
  height: 26px;
  background: var(--c-ink-100);
  border-radius: var(--r-4);
  overflow: hidden;
}

.f-bar {
  height: 100%;
  border-radius: var(--r-4);
  transition: width var(--dur-base) var(--dur-ease);
}

/* 由深到浅的五段绿：仅作视觉分层，具体数值始终以文字为准 */
.lv0 {
  background: #2f7d4f;
}

.lv1 {
  background: #3d8a5c;
}

.lv2 {
  background: #4f976c;
}

.lv3 {
  background: #67a680;
}

.lv4 {
  background: #86b797;
}

/* ---------- 滞销表 ---------- */
.stale-tb {
  width: 100%;
}

.stale-tb :deep(th.el-table__cell) {
  background: var(--c-bg-soft);
  font-size: 11.5px;
  font-weight: 500;
  color: var(--c-ink-500);
  padding: 6px 0;
}

.stale-tb :deep(td.el-table__cell) {
  font-size: var(--fs-12);
  padding: 8px 0;
}

.stale-tb :deep(.el-table__empty-block) {
  min-height: 150px;
}

.stale-tb :deep(.el-table__empty-text) {
  font-size: var(--fs-12);
  color: var(--c-ink-400);
  line-height: 1.7;
}

.stale-title {
  color: var(--c-ink-800);
}

.cat-tag {
  display: inline-block;
  padding: 1px 7px;
  border-radius: 3px;
  background: var(--c-ink-100);
  color: var(--c-ink-600);
  font-size: 11px;
}

.days-bad {
  color: var(--c-danger);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.op {
  cursor: pointer;
  font-size: var(--fs-12);
}

/* ---------- 碳减排口径弹窗 ---------- */
.carbon-lb {
  font-size: var(--fs-12);
  color: var(--c-ink-400);
  margin-bottom: 6px;
}

.formula {
  font-size: var(--fs-12);
  line-height: 1.9;
  color: var(--c-ink-800);
  background: var(--c-bg-soft);
  border: 1px solid var(--c-line-soft);
  border-radius: var(--r-4);
  padding: 10px 12px;
  margin-bottom: var(--sp-12);
}

.carbon-cur {
  font-size: var(--fs-12);
  color: var(--c-ink-600);
  margin-bottom: var(--sp-16);
}

.carbon-cur b {
  color: var(--c-primary);
  font-size: var(--fs-14);
}

.factor-tb {
  width: 100%;
  min-width: 420px;
  font-size: var(--fs-12);
  margin-bottom: var(--sp-12);
}

/* 表格保持列宽，窗口不够时由外层滚动 */
.table-scroll {
  width: 100%;
  overflow-x: auto;
}

@media (max-width: 1279px) {
  .table-scroll :deep(.stale-tb) {
    min-width: 520px;
  }
}

.factor-tb th,
.factor-tb td {
  border-bottom: 1px solid var(--c-line-soft);
  padding: 7px 8px;
  text-align: left;
  font-weight: 400;
  color: var(--c-ink-700);
}

.factor-tb th {
  background: var(--c-bg-soft);
  color: var(--c-ink-500);
  font-size: 11.5px;
}

.declare {
  font-size: var(--fs-12);
  line-height: 1.8;
  color: var(--c-ink-500);
  background: var(--c-warning-s);
  border-radius: var(--r-4);
  padding: 9px 12px;
}

.declare b {
  color: var(--c-warning-d);
}

/* ---------- 骨架屏 ---------- */
.sk-kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--sp-16);
  margin-bottom: var(--sp-16);
}

.sk-block {
  background: linear-gradient(
    90deg,
    var(--c-ink-100) 25%,
    var(--c-bg-soft) 37%,
    var(--c-ink-100) 63%
  );
  background-size: 400% 100%;
  animation: dash-shimmer calc(var(--dur-slow) * 3.5) ease-in-out infinite;
  border-radius: var(--r-8);
}

.sk-kpi {
  height: 96px;
}

.sk-card {
  height: 264px;
}

@keyframes dash-shimmer {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: 0 0;
  }
}

@media (max-width: 1023px) {
  .sk-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
