import axios from 'axios'
import type { Brand, Category, Perfume, PerfumeInput } from '../types/catalog'
import { csrfHeaders } from './accountApi'

const api = axios.create({
  baseURL: '/api',
  timeout: 10_000,
})

export const catalogApi = {
  async listPerfumes(signal?: AbortSignal) {
    return (await api.get<Perfume[]>('/perfumes', { signal })).data
  },
  async getPerfume(id: number, signal?: AbortSignal) {
    return (await api.get<Perfume>(`/perfumes/${id}`, { signal })).data
  },
  async createPerfume(perfume: PerfumeInput) {
    return (await api.post<Perfume>('/perfumes', perfume, { headers: await csrfHeaders() })).data
  },
  async updatePerfume(id: number, perfume: PerfumeInput) {
    return (await api.put<Perfume>(`/perfumes/${id}`, perfume, { headers: await csrfHeaders() })).data
  },
  async deletePerfume(id: number) {
    await api.delete(`/perfumes/${id}`, { headers: await csrfHeaders() })
  },
  async listBrands(signal?: AbortSignal) {
    return (await api.get<Brand[]>('/brands', { signal })).data
  },
  async listCategories(signal?: AbortSignal) {
    return (await api.get<Category[]>('/categories', { signal })).data
  },
}
