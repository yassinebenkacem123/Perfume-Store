import { useOutletContext } from 'react-router-dom'

export interface StoreState {
  favorites: number[]
  bag: Record<number, number>
  toggleFavorite: (id: number) => void
  setQuantity: (id: number, quantity: number) => void
}

export function useStore() {
  return useOutletContext<StoreState>()
}
