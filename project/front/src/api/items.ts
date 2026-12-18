// 发现页接口：列表参数在请求层序列化，页面不直接拼 query 字符串
import { api } from './http'
import type {
  DiscoverItemsData,
  DiscoverSort,
  DonateItemInput,
  ItemDetail,
  ReservationCreated,
} from '@/types'

export interface DiscoverItemsParams {
  categoryId?: number
  stationId?: number
  condition?: string[]
  keyword?: string
  onlyAvailable?: boolean
  sort?: DiscoverSort
  page?: number
  size?: number
}

export function fetchDiscoverItems(params: DiscoverItemsParams) {
  return api.get<DiscoverItemsData>('/items', {
    params: {
      ...params,
      // 多值条件拼逗号串：避免 axios 默认的 condition[]= 形式与后端参数名对不上
      condition: params.condition?.length ? params.condition.join(',') : undefined,
      onlyAvailable:
        params.onlyAvailable === undefined ? undefined : params.onlyAvailable ? '1' : '0',
    },
  })
}

export function fetchItemDetail(id: number) {
  return api.get<ItemDetail>(`/items/${id}`)
}

/** 创建预约（整单占用），余量与上限校验都在后端完成 */
export function createReservation(id: number, qty: number) {
  return api.post<ReservationCreated>(`/items/${id}/reservations`, { qty })
}

export interface UploadResult {
  /** 可直接使用的预览地址 /uploads/xxx */
  url: string
  /** 写进 imagesJson 的文件名 */
  fileName: string
}

export function uploadImage(blob: Blob, filename: string) {
  const form = new FormData()
  // 第三个参数决定 multipart 的文件名，服务端只看 mimetype 与大小
  form.append('file', blob, filename)
  return api.post<UploadResult>('/upload', form)
}

export function createItem(payload: DonateItemInput) {
  return api.post<{ id: number }>('/items', payload)
}

export function updateItem(id: number, payload: DonateItemInput) {
  return api.patch<{ id: number; status: string }>(`/items/${id}`, payload)
}

export function watchItem(id: number) {
  return api.post<{ watched: boolean; watchCount: number }>(`/items/${id}/watch`)
}

export function unwatchItem(id: number) {
  return api.delete<{ watched: boolean; watchCount: number }>(`/items/${id}/watch`)
}
