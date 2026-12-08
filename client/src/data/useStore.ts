import { useOutletContext } from 'react-router-dom'
import type { Brand, Category, Perfume } from '../types/catalog'

export interface StoreState {
  perfumes: Perfume[]
  brands: Brand[]
  categories: Category[]
  catalogStatus: 'loading' | 'ready' | 'error'
  refreshCatalog: () => void
  favorites: number[]
  bag: Record<number, number>
  toggleFavorite: (id: number) => void
  setQuantity: (id: number, quantity: number) => void
  clearBag: () => void
}

export function useStore() {
  return useOutletContext<StoreState>()
}
