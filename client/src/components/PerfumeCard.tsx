import { motion, useReducedMotion } from 'framer-motion'
import { Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatPrice } from '../data/formatPrice'
import { useStore } from '../data/useStore'
import type { Perfume } from '../types/catalog'

export function PerfumeCard({ perfume }: { perfume: Perfume }) {
  const { favorites, toggleFavorite } = useStore()
  const reduceMotion = useReducedMotion()
  const saved = favorites.includes(perfume.id)
  const to = `/shop/${perfume.id}`

  return (
    <motion.article className="perfume-card" whileHover={reduceMotion ? undefined : { y: -4 }} transition={{ duration: 0.2 }}>
      <Link className="product-image-link" to={to} aria-label={perfume.name}>
        <img src={perfume.imageUrl} alt="" loading="lazy" decoding="async" width="640" height="640" />
      </Link>
      <button type="button" className="icon-button save-button" aria-label={`Save ${perfume.name}`} aria-pressed={saved} onClick={() => toggleFavorite(perfume.id)}>
        <Heart fill={saved ? 'currentColor' : 'none'} />
      </button>
      <div className="perfume-caption">
        <div><h3><Link to={to}>{perfume.name}</Link></h3><p>{perfume.category.name} · {perfume.volume} ml</p></div>
        <span>{formatPrice(perfume.price)}</span>
      </div>
    </motion.article>
  )
}
