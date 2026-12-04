// 个人记录接口：列表不做分页，一次拿全量（课程数据量小）
import { api } from './http'
import type { MyDonation, MyReservation } from '@/types'

export function fetchMyDonations() {
  return api.get<MyDonation[]>('/my/donations')
}

export function fetchMyReservations() {
  return api.get<MyReservation[]>('/my/reservations')
}

export function cancelReservation(id: number) {
  return api.post<{ id: number; status: string }>(`/reservations/${id}/cancel`)
}
