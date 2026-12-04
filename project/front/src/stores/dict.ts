// 字典（品类 / 驿站）全局只读缓存：一份数据一个时间戳，
// 1 小时内重复调用直接吃内存值，避免每进一次页面就多打两个请求
import { defineStore } from 'pinia'
import { api } from '@/api/http'
import type { Category, Station } from '@/types'

const CACHE_TTL = 60 * 60 * 1000

// 请求去重放在模块级而不是 state：并发调用共享同一个 Promise，
// 同时避免把不可序列化的 Promise 塞进 Pinia state
let categoriesTask: Promise<Category[]> | null = null
let stationsTask: Promise<Station[]> | null = null

export const useDictStore = defineStore('dict', {
  state: () => ({
    categories: [] as Category[],
    stations: [] as Station[],
    categoriesAt: 0,
    stationsAt: 0,
  }),
  actions: {
    /** force = true 时跳过缓存（后台改了品类/驿站后手动刷新） */
    async ensureCategories(force = false): Promise<Category[]> {
      if (!force && this.categories.length > 0 && Date.now() - this.categoriesAt < CACHE_TTL) {
        return this.categories
      }
      if (!categoriesTask) {
        categoriesTask = api
          .get<Category[]>('/categories')
          .then((list) => {
            this.categories = list
            this.categoriesAt = Date.now()
            return list
          })
          .finally(() => {
            categoriesTask = null
          })
      }
      // 失败不做兜底：调用方需要知道字典没拉到（如筛选区无法渲染）
      return categoriesTask
    },

    async ensureStations(force = false): Promise<Station[]> {
      if (!force && this.stations.length > 0 && Date.now() - this.stationsAt < CACHE_TTL) {
        return this.stations
      }
      if (!stationsTask) {
        stationsTask = api
          .get<Station[]>('/stations')
          .then((list) => {
            this.stations = list
            this.stationsAt = Date.now()
            return list
          })
          .finally(() => {
            stationsTask = null
          })
      }
      return stationsTask
    },
  },
})
