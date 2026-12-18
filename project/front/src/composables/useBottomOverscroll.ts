import {
  computed,
  onBeforeUnmount,
  onMounted,
  readonly,
  ref,
  watch,
  type ComputedRef,
  type Ref,
} from 'vue'

export interface UseBottomOverscrollOptions {
  /** 是否允许触发触底物理回弹（仅在无更多数据且列表非空时开启） */
  enabled: Readonly<Ref<boolean>>
  /** 最大橡皮筋拉伸上限（px），默认 46 */
  maxPull?: number
}

export interface UseBottomOverscrollReturn {
  /** 当前向上拉伸位移（px，正值表示内容上移、底部露白压缩回弹） */
  offset: Readonly<Ref<number>>
  /** 是否处于拉扯或弹簧回弹运动中 */
  isActive: Readonly<Ref<boolean>>
  /** 每次触底回弹或拉扯时递增，便于UI同步做轻微强调反馈 */
  bounceCount: Readonly<Ref<number>>
  /** 绑定到列表容器的行内样式：静止时返回 undefined，避免常驻 transform */
  overscrollStyle: ComputedRef<Record<string, string> | undefined>
  /** 立即归零状态并清理定时器/动画帧 */
  reset: () => void
}

const STIFFNESS = 230
const DAMPING = 18.5

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function isAtBottom(): boolean {
  const doc = document.documentElement
  return window.innerHeight + window.scrollY >= doc.scrollHeight - 4
}

/**
 * 为长列表底部提供 Apple 式橡皮筋阻尼拉扯与真实二阶弹簧回弹：
 * 1. 滑到底部瞬间的惯性轻弹；
 * 2. 已在底部继续向下滚轮时的渐进阻尼拉扯与松手回弹；
 * 3. 移动端/触控屏底部上滑跟手阻尼与松手回弹。
 */
export function useBottomOverscroll(
  options: UseBottomOverscrollOptions,
): UseBottomOverscrollReturn {
  const maxPull = options.maxPull ?? 46

  const offset = ref(0)
  const isActive = ref(false)
  const bounceCount = ref(0)

  let velocity = 0
  let rawPull = 0
  let rafId: number | null = null
  let releaseTimer: number | null = null
  let lastFrameTime = 0

  let prevScrollY = 0
  let prevScrollTime = 0
  let prevAtBottom = false

  let touchDragging = false
  let lastTouchY = 0

  function rubberBand(raw: number): number {
    const clamped = Math.max(0, raw)
    return maxPull * (1 - Math.exp(-clamped / (maxPull * 2.1)))
  }

  function clearReleaseTimer(): void {
    if (releaseTimer !== null) {
      window.clearTimeout(releaseTimer)
      releaseTimer = null
    }
  }

  function cancelRaf(): void {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId)
      rafId = null
    }
  }

  function stepSpring(now: number): void {
    const dt = Math.min((now - lastFrameTime) / 1000, 0.032)
    lastFrameTime = now

    const accel = -STIFFNESS * offset.value - DAMPING * velocity
    velocity += accel * dt
    offset.value += velocity * dt

    if (Math.abs(offset.value) < 0.12 && Math.abs(velocity) < 0.4) {
      offset.value = 0
      velocity = 0
      rawPull = 0
      isActive.value = false
      rafId = null
      return
    }

    rafId = window.requestAnimationFrame(stepSpring)
  }

  function startSpring(): void {
    if (rafId !== null) return
    isActive.value = true
    lastFrameTime = performance.now()
    rafId = window.requestAnimationFrame(stepSpring)
  }

  function reset(): void {
    clearReleaseTimer()
    cancelRaf()
    offset.value = 0
    velocity = 0
    rawPull = 0
    touchDragging = false
    isActive.value = false
  }

  function onScroll(): void {
    const now = performance.now()
    const curY = window.scrollY
    const nowAtBottom = isAtBottom()
    const dy = curY - prevScrollY
    const elapsedMs = Math.max(8, now - prevScrollTime)

    if (
      options.enabled.value &&
      !prefersReducedMotion() &&
      !prevAtBottom &&
      nowAtBottom &&
      dy > 2 &&
      !touchDragging &&
      releaseTimer === null
    ) {
      const speed = dy / elapsedMs
      const impulse = Math.min(18, Math.max(8, 8 + speed * 4.5))
      offset.value = Math.max(offset.value, impulse * 0.65)
      velocity = Math.max(velocity, impulse * 8)
      isActive.value = true
      bounceCount.value += 1
      startSpring()
    }

    prevScrollY = curY
    prevScrollTime = now
    prevAtBottom = nowAtBottom
  }

  function onWheel(event: WheelEvent): void {
    if (!options.enabled.value || prefersReducedMotion()) return

    if (isAtBottom() && event.deltaY > 0) {
      clearReleaseTimer()
      cancelRaf()

      if (!isActive.value) {
        bounceCount.value += 1
        isActive.value = true
      }

      const step = Math.min(event.deltaY, 80) * 0.42
      rawPull = Math.min(maxPull * 4, rawPull + step)
      offset.value = rubberBand(rawPull)
      velocity = 0

      releaseTimer = window.setTimeout(() => {
        releaseTimer = null
        rawPull = 0
        startSpring()
      }, 110)
      return
    }

    if (event.deltaY < 0 && (rawPull > 0 || offset.value > 0)) {
      clearReleaseTimer()
      rawPull = 0
      startSpring()
    }
  }

  function onTouchStart(event: TouchEvent): void {
    if (!options.enabled.value || prefersReducedMotion() || event.touches.length !== 1) return
    lastTouchY = event.touches[0].clientY
    touchDragging = isAtBottom()
  }

  function onTouchMove(event: TouchEvent): void {
    if (!options.enabled.value || prefersReducedMotion() || event.touches.length !== 1) return
    const curY = event.touches[0].clientY
    const delta = lastTouchY - curY
    lastTouchY = curY

    if (isAtBottom() && delta > 0) {
      clearReleaseTimer()
      cancelRaf()

      if (!touchDragging) {
        touchDragging = true
      }
      if (!isActive.value) {
        bounceCount.value += 1
        isActive.value = true
      }

      rawPull = Math.min(maxPull * 4, rawPull + delta * 0.65)
      offset.value = rubberBand(rawPull)
      velocity = 0
      return
    }

    if (touchDragging && delta < 0 && rawPull > 0) {
      rawPull = Math.max(0, rawPull + delta * 0.65)
      offset.value = rubberBand(rawPull)
    }
  }

  function onTouchEnd(): void {
    if (!touchDragging && rawPull === 0) return
    touchDragging = false
    rawPull = 0
    if (offset.value > 0) {
      startSpring()
    } else {
      isActive.value = false
    }
  }

  watch(options.enabled, (val) => {
    if (!val) {
      reset()
    }
  })

  onMounted(() => {
    prevScrollY = window.scrollY
    prevScrollTime = performance.now()
    prevAtBottom = isAtBottom()

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchEnd, { passive: true })
  })

  onBeforeUnmount(() => {
    reset()
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('wheel', onWheel)
    window.removeEventListener('touchstart', onTouchStart)
    window.removeEventListener('touchmove', onTouchMove)
    window.removeEventListener('touchend', onTouchEnd)
    window.removeEventListener('touchcancel', onTouchEnd)
  })

  const overscrollStyle = computed<Record<string, string> | undefined>(() => {
    if (offset.value === 0 && !isActive.value) return undefined
    const y = offset.value === 0 ? 0 : -offset.value
    return {
      transform: `translate3d(0, ${y.toFixed(2)}px, 0)`,
      willChange: 'transform',
    }
  })

  return {
    offset: readonly(offset),
    isActive: readonly(isActive),
    bounceCount: readonly(bounceCount),
    overscrollStyle,
    reset,
  }
}
