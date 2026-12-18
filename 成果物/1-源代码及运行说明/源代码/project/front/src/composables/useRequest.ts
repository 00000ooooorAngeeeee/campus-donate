// 页面级请求的统一入口：把 loading / error / data 三件事收口，
// 页面只关心"渲染哪个态"，不用每个页面重复写 try/catch
import { ref, shallowRef } from 'vue'
import { BizError } from '@/types'

interface UseRequestOptions<T> {
  /** 默认立即请求；依赖 route 参数等场景可在参数就绪后手动 refresh */
  immediate?: boolean
  initialData?: T | null
}

/** 任何异常都要变成能直接展示的中文，而不是把 AxiosError 原样抛给模板 */
function toDisplayMessage(err: unknown): string {
  if (err instanceof BizError) return err.message
  if (err instanceof Error && err.message) return err.message
  return '请求失败，请稍后重试'
}

export function useRequest<T>(fetcher: () => Promise<T>, options: UseRequestOptions<T> = {}) {
  const data = shallowRef<T | null>(options.initialData ?? null)
  const loading = ref(false)
  const error = ref('')
  // 单独留一份业务码：页面据此把 1003 渲染成"无权限"而不是可重试的"加载失败"
  const errorCode = ref<number | null>(null)

  // 竞态保护：快速切换筛选条件时，只认最后一次请求的结果
  let seq = 0

  async function refresh(): Promise<T | null> {
    const current = ++seq
    loading.value = true
    error.value = ''
    errorCode.value = null
    try {
      const result = await fetcher()
      if (current === seq) data.value = result
      return result
    } catch (e) {
      // 转成文案不等于吞错误：错误原因保留在 error 上，由页面决定就地提示还是整页错误态
      if (current === seq) {
        error.value = toDisplayMessage(e)
        errorCode.value = e instanceof BizError ? e.code : null
      }
      return null
    } finally {
      if (current === seq) loading.value = false
    }
  }

  if (options.immediate !== false) {
    void refresh()
  }

  return { data, loading, error, errorCode, refresh }
}
