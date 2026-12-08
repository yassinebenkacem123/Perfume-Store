import axios from 'axios'
import type { Brand, Category, Perfume } from '../types/catalog'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10_000,
})

type PerfumeInput = Omit<Perfume, 'id'>

export const catalogApi = {
  async listPerfumes(signal?: AbortSignal) {
    return (await api.get<Perfume[]>('/perfumes', { signal })).data
  },
  async getPerfume(id: number, signal?: AbortSignal) {
    return (await api.get<Perfume>(`/perfumes/${id}`, { signal })).data
  },
  async createPerfume(perfume: PerfumeInput) {
    return (await api.post<Perfume>('/perfumes', perfume)).data
  },
  async updatePerfume(id: number, perfume: PerfumeInput) {
    return (await api.put<Perfume>(`/perfumes/${id}`, perfume)).data
  },
  async deletePerfume(id: number) {
    await api.delete(`/perfumes/${id}`)
  },
  async listBrands(signal?: AbortSignal) {
    return (await api.get<Brand[]>('/brands', { signal })).data
  },
  async listCategories(signal?: AbortSignal) {
    return (await api.get<Category[]>('/categories', { signal })).data
  },
}
