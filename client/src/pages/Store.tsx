import { ArrowLeft, Heart, Minus, Plus, Search, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { PerfumeCard } from '../components/PerfumeCard'
import { articles } from '../data/articles'
import { categories, formatPrice, perfumes } from '../data/catalog'
import { useStore } from '../data/useStore'
import type { Perfume } from '../types/catalog'

export function Catalog() {
  const [params, setParams] = useSearchParams()
  const { favorites } = useStore()
  const savedOnly = params.get('saved') === '1'
  const focusSearch = params.get('search') === '1'
  const searchInput = useRef<HTMLInputElement>(null)
  const query = params.get('q') ?? ''
  const category = params.get('family') ?? ''
  const sort = params.get('sort') ?? ''
  const needle = query.trim().toLowerCase()
  useEffect(() => {
    if (focusSearch) {
      const frame = requestAnimationFrame(() => searchInput.current?.focus())
      return () => cancelAnimationFrame(frame)
    }
  }, [focusSearch])
  const results = perfumes.filter((product) =>
    (!savedOnly || favorites.includes(product.id)) &&
    (!category || product.category.name === category) &&
    `${product.name} ${product.category.name} ${product.description}`.toLowerCase().includes(needle),
  )
  if (sort === 'price-low') results.sort((first, second) => first.price - second.price)
  if (sort === 'price-high') results.sort((first, second) => second.price - first.price)

  function filter(key: string, value: string) {
    setParams((previous) => {
      const next = new URLSearchParams(previous)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    }, { replace: true })
  }

  return (
    <section className="container section-space inner-page">
      <h1>{savedOnly ? 'Saved Perfumes' : 'Shop Fragrances'}</h1>
      <div className="catalog-controls">
        <label className="search-field"><Search aria-hidden="true" /><span className="sr-only">Search perfumes</span>
          <input type="search" placeholder="Search fragrances" value={query} onChange={(event) => filter('q', event.target.value)}
            ref={searchInput} />
        </label>
        <label><span className="sr-only">Fragrance family</span>
          <select value={category} onChange={(event) => filter('family', event.target.value)}>
            <option value="">All fragrance families</option>
            {categories.map(({ id, name }) => <option key={id}>{name}</option>)}
          </select>
        </label>
        <label><span className="sr-only">Sort fragrances</span>
          <select value={sort} onChange={(event) => filter('sort', event.target.value)}>
            <option value="">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option>
          </select>
        </label>
      </div>
      <p className="result-count" role="status">{results.length} {results.length === 1 ? 'fragrance' : 'fragrances'}</p>
      {results.length > 0 ? <div className="product-grid">{results.map((perfume) => <PerfumeCard key={perfume.id} perfume={perfume} />)}</div> : (
        <div className="empty-state">
          <p>{savedOnly && favorites.length === 0 ? 'Save a fragrance using the heart on its product card.' : 'No fragrances match these filters.'}</p>
          <Link className="button button-outline" to={savedOnly && favorites.length > 0 ? '/shop?saved=1' : '/shop'}>Browse Fragrances</Link>
        </div>
      )}
    </section>
  )
}

function ProductDetails({ perfume }: { perfume: Perfume }) {
  const { bag, setQuantity, favorites, toggleFavorite } = useStore()
  const [status, setStatus] = useState('')
  const quantity = bag[perfume.id] ?? 0
  const saved = favorites.includes(perfume.id)
  const atLimit = quantity >= perfume.stock

  return (
    <div className="detail-grid">
      <img src={perfume.imageUrl} alt={`${perfume.name} perfume bottle`} width="640" height="640" />
      <div className="detail-copy">
        <p className="detail-meta">{perfume.category.name} · {perfume.volume} ml</p>
        <h1>{perfume.name}</h1>
        <p className="detail-price">{formatPrice(perfume.price)}</p>
        <p>{perfume.description}</p>
        <div className="detail-actions">
          <button className="button" type="button" disabled={atLimit} onClick={() => {
            setQuantity(perfume.id, quantity + 1)
            setStatus(`${quantity + 1} in your shopping bag.`)
          }}>{perfume.stock === 0 ? 'Sold Out' : atLimit ? 'Stock Limit Reached' : 'Add to Bag'}</button>
          <button type="button" className="icon-button save-detail" aria-label={`Save ${perfume.name}`} aria-pressed={saved} onClick={() => toggleFavorite(perfume.id)}>
            <Heart fill={saved ? 'currentColor' : 'none'} />
          </button>
        </div>
        <p className="detail-status" role="status">{status}</p>
        {quantity > 0 && <Link className="text-link" to="/bag">View Shopping Bag</Link>}
      </div>
    </div>
  )
}

export function Product() {
  const { id } = useParams()
  const perfume = perfumes.find((product) => String(product.id) === id)
  if (!perfume) return <MissingPage title="Fragrance not found" />
  return <section className="container section-space inner-page">
    <Link className="back-link" to="/shop"><ArrowLeft size={16} /> All fragrances</Link>
    <ProductDetails key={perfume.id} perfume={perfume} />
  </section>
}

export function Bag() {
  const { bag, setQuantity } = useStore()
  const items = perfumes.filter(({ id }) => bag[id] > 0)
  const total = items.reduce((sum, item) => sum + item.price * bag[item.id], 0)
  return (
    <section className="container section-space inner-page">
      <h1>Shopping Bag</h1>
      {items.length === 0 ? <div className="empty-state"><p>Your shopping bag is empty.</p><Link className="button" to="/shop">Shop Fragrances</Link></div> : (
        <div className="bag-grid">
          <ul className="bag-items">
            {items.map(({ id, name, imageUrl, price, stock, volume }) => (
              <li key={id} className="bag-item">
                <Link to={`/shop/${id}`} tabIndex={-1} aria-hidden="true"><img src={imageUrl} alt="" width="96" height="96" /></Link>
                <div><Link to={`/shop/${id}`}>{name}</Link><p>{volume} ml · {formatPrice(price)}</p></div>
                <div className="quantity" aria-label={`Quantity for ${name}`} role="group">
                  <button type="button" className="icon-button" aria-label={`Decrease ${name} quantity`} disabled={bag[id] <= 1} onClick={() => setQuantity(id, bag[id] - 1)}><Minus size={16} /></button>
                  <span aria-live="polite">{bag[id]}</span>
                  <button type="button" className="icon-button" aria-label={`Increase ${name} quantity`} disabled={bag[id] >= stock} onClick={() => setQuantity(id, bag[id] + 1)}><Plus size={16} /></button>
                </div>
                <button type="button" className="icon-button" aria-label={`Remove ${name}`} onClick={() => setQuantity(id, 0)}><Trash2 size={17} /></button>
              </li>
            ))}
          </ul>
          <aside className="bag-summary">
            <h2>Order Summary</h2><p><span>Subtotal</span><strong>{formatPrice(total)}</strong></p>
            <Link className="button button-outline" to="/shop">Continue Shopping</Link>
          </aside>
        </div>
      )}
    </section>
  )
}

export function Article() {
  const { slug } = useParams()
  const article = articles.find((item) => item.slug === slug)
  if (!article) return <MissingPage title="Article not found" />
  return (
    <article className="container section-space inner-page journal-detail">
      <Link className="back-link" to="/#journal"><ArrowLeft size={16} /> Latest articles</Link>
      <h1>{article.title}</h1>
      <img src={article.image} alt={article.alt} width="640" height="640" />
      <p>{article.body}</p>
    </article>
  )
}

export function MissingPage({ title = 'Page not found' }: { title?: string }) {
  return <section className="container section-space inner-page"><h1>{title}</h1><Link className="button" to="/">Back to Home</Link></section>
}
