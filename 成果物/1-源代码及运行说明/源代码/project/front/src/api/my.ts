// 个人记录接口：列表不做分页，一次拿全量（课程数据量小）
import { api } from './http'
import type { MyDonation, MyNotificationsData, MyReservation, MyWatch } from '@/types'

export function fetchMyDonations() {
  return api.get<MyDonation[]>('/my/donations')
}

export function fetchMyReservations() {
  return api.get<MyReservation[]>('/my/reservations')
}

export function fetchMyWatches() {
  return api.get<MyWatch[]>('/my/watches')
}

export function fetchMyNotifications() {
  return api.get<MyNotificationsData>('/my/notifications')
}

export function markNotificationRead(id?: number) {
  return api.post<{ unreadCount: number }>('/my/notifications/read', id ? { id } : {})
}

export function cancelReservation(id: number) {
  return api.post<{ id: number; status: string }>(`/reservations/${id}/cancel`)
}
