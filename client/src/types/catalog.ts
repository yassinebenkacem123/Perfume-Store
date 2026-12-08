export interface Brand {
  id: number
  name: string
  description?: string
}

export interface Category {
  id: number
  name: string
  description?: string
}

export interface Perfume {
  id: number
  name: string
  description: string
  price: number
  stock: number
  volume: number
  imageUrl: string
  featured: boolean
  brand: Brand
  category: Category
}

export type PerfumeInput = Omit<Perfume, 'id' | 'brand' | 'category'> & {
  brandId: number
  categoryId: number
}
