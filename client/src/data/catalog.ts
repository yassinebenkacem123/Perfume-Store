import type { Brand, Category, Perfume } from '../types/catalog'

const brand: Brand = { id: 1, name: 'ParfumStore' }
const amber: Category = { id: 1, name: 'Amber' }
const floral: Category = { id: 2, name: 'Floral' }
const woody: Category = { id: 3, name: 'Woody' }
const fresh: Category = { id: 4, name: 'Fresh' }

export const categories = [amber, floral, woody, fresh]

export const perfumes: Perfume[] = [
  {
    id: 1, name: 'Golden Elixir', brand, category: amber, price: 125, stock: 16, volume: 100,
    imageUrl: '/images/golden-elixir.webp',
    description: 'Spiced bergamot opens into a warm amber accord, softened by vanilla and a lingering trace of sandalwood.',
  },
  {
    id: 2, name: 'Rose Éclat', brand, category: floral, price: 105, stock: 12, volume: 75,
    imageUrl: '/images/rose-eclat.webp',
    description: 'Velvety rose petals meet ripe lychee and pink pepper, then settle into a delicate veil of white musk.',
  },
  {
    id: 3, name: 'Midnight Oud', brand, category: woody, price: 145, stock: 9, volume: 100,
    imageUrl: '/images/midnight-oud.webp',
    description: 'Smoky oud and cedar lead into a heart of saffron, with a slow, resinous finish of balsam and patchouli.',
  },
  {
    id: 4, name: 'Azure Bloom', brand, category: fresh, price: 95, stock: 20, volume: 75,
    imageUrl: '/images/azure-bloom.webp',
    description: 'Bright citrus and sea salt give way to neroli and airy jasmine, leaving a clean finish of driftwood and musk.',
  },
]

export const formatPrice = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format
