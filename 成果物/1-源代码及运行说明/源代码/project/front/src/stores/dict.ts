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
  getters: {
    /** 1 小时内取过即视为新鲜；过期后重新拉取 */
    categoriesFresh: (s) => s.categories.length > 0 && Date.now() - s.categoriesAt < CACHE_TTL,
    stationsFresh: (s) => s.stations.length > 0 && Date.now() - s.stationsAt < CACHE_TTL,
  },
  actions: {
    /**
     * 发现页/捐赠页的列表接口会顺带返回字典，这里把它写进同一份 1 小时缓存，
     * 下次进入页面时筛选条可先用缓存渲染，不必等列表请求返回
     */
    setFromList(categories: Category[], stations: Station[]): void {
      if (categories.length) {
        this.categories = categories
        this.categoriesAt = Date.now()
      }
      if (stations.length) {
        this.stations = stations
        this.stationsAt = Date.now()
      }
    },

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
