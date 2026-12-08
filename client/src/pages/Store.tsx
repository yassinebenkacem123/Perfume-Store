import { ArrowLeft, Heart, Minus, Plus, Search, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { toast } from 'react-toastify/unstyled'
import { CatalogStatus } from '../components/CatalogStatus'
import { PerfumeCard } from '../components/PerfumeCard'
import { articles } from '../data/articles'
import { formatPrice } from '../data/formatPrice'
import { useStore } from '../data/useStore'
import type { Perfume } from '../types/catalog'

export function Catalog() {
  const [params, setParams] = useSearchParams()
  const { favorites, perfumes, categories, catalogStatus } = useStore()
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
      {catalogStatus !== 'ready' ? <CatalogStatus /> : <>
      <p className="result-count" role="status">{results.length} {results.length === 1 ? 'fragrance' : 'fragrances'}</p>
      {results.length > 0 ? <div className="product-grid">{results.map((perfume) => <PerfumeCard key={perfume.id} perfume={perfume} />)}</div> : (
        <div className="empty-state">
          <p>{savedOnly && favorites.length === 0 ? 'Save a fragrance using the heart on its product card.' : 'No fragrances match these filters.'}</p>
          <Link className="button button-outline" to={savedOnly && favorites.length > 0 ? '/shop?saved=1' : '/shop'}>Browse Fragrances</Link>
        </div>
      )}
      </>}
    </section>
  )
}

function ProductDetails({ perfume }: { perfume: Perfume }) {
  const { bag, setQuantity, favorites, toggleFavorite } = useStore()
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
            toast.success('Fragrance added to your bag.', { toastId: `bag-add-${perfume.id}` })
          }}>{perfume.stock === 0 ? 'Sold Out' : atLimit ? 'Stock Limit Reached' : 'Add to Bag'}</button>
          <button type="button" className="icon-button save-detail" aria-label={`Save ${perfume.name}`} aria-pressed={saved} onClick={() => toggleFavorite(perfume.id)}>
            <Heart fill={saved ? 'currentColor' : 'none'} />
          </button>
        </div>
        {quantity > 0 && <Link className="text-link" to="/bag">View Shopping Bag</Link>}
      </div>
    </div>
  )
}

export function Product() {
  const { id } = useParams()
  const { perfumes, catalogStatus } = useStore()
  if (catalogStatus !== 'ready') return <section className="container section-space inner-page"><CatalogStatus /></section>
  const perfume = perfumes.find((product) => String(product.id) === id)
  if (!perfume) return <MissingPage title="Fragrance not found" />
  return <section className="container section-space inner-page">
    <Link className="back-link" to="/shop"><ArrowLeft size={16} /> All fragrances</Link>
    <ProductDetails key={perfume.id} perfume={perfume} />
  </section>
}

export function Bag() {
  const { bag, setQuantity, clearBag, perfumes, catalogStatus } = useStore()
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [placingOrder, setPlacingOrder] = useState(false)
  const [order, setOrder] = useState<{ number: string; email: string; total: number; count: number } | null>(null)
  const items = perfumes.filter(({ id }) => bag[id] > 0)
  const total = items.reduce((sum, item) => sum + item.price * bag[item.id], 0)
  const itemCount = items.reduce((sum, item) => sum + bag[item.id], 0)

  function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (placingOrder || items.length === 0) return
    const email = String(new FormData(event.currentTarget).get('email') ?? '').trim()
    setPlacingOrder(true)
    window.setTimeout(() => {
      const orderNumber = `PS-${Math.floor(100000 + Math.random() * 900000)}`
      setOrder({ number: orderNumber, email, total, count: itemCount })
      clearBag()
      setCheckoutOpen(false)
      setPlacingOrder(false)
      toast.success(`Demo order ${orderNumber} placed!`, { toastId: `order-${orderNumber}` })
    }, 600)
  }

  return (
    <section className="container section-space inner-page">
      <h1>Shopping Bag</h1>
      {catalogStatus !== 'ready' ? <CatalogStatus /> : order ? (
        <div className="empty-state checkout-confirmation" role="status">
          <h2>Thank you for your order</h2>
          <p>Order <strong>{order.number}</strong> ({order.count} {order.count === 1 ? 'item' : 'items'}, {formatPrice(order.total)}) has been recorded for <strong>{order.email}</strong>. This is a demo checkout — no payment was charged.</p>
          <Link className="button" to="/shop">Continue Shopping</Link>
        </div>
      ) : items.length === 0 ? <div className="empty-state"><p>Your shopping bag is empty.</p><Link className="button" to="/shop">Shop Fragrances</Link></div> : (
        <div className="bag-grid">
          <ul className="bag-items">
            {items.map(({ id, name, imageUrl, price, stock, volume }) => (
              <li key={id} className="bag-item">
                <Link to={`/shop/${id}`} tabIndex={-1} aria-hidden="true"><img src={imageUrl} alt="" width="96" height="96" /></Link>
                <div><Link to={`/shop/${id}`}>{name}</Link><p>{volume} ml · {formatPrice(price)}</p></div>
                <div className="quantity" aria-label={`Quantity for ${name}`} role="group">
                  <button type="button" className="icon-button" aria-label={`Decrease ${name} quantity`} disabled={bag[id] <= 1 || placingOrder} onClick={() => setQuantity(id, bag[id] - 1)}><Minus size={16} /></button>
                  <span aria-live="polite">{bag[id]}</span>
                  <button type="button" className="icon-button" aria-label={`Increase ${name} quantity`} disabled={bag[id] >= stock || placingOrder} onClick={() => setQuantity(id, bag[id] + 1)}><Plus size={16} /></button>
                </div>
                <button type="button" className="icon-button" aria-label={`Remove ${name}`} disabled={placingOrder} onClick={() => {
                  setQuantity(id, 0)
                  toast.success('Fragrance removed from your bag.', { toastId: `bag-remove-${id}` })
                }}><Trash2 size={17} /></button>
              </li>
            ))}
          </ul>
          <aside className="bag-summary">
            <h2>Order Summary</h2><p><span>Subtotal</span><strong>{formatPrice(total)}</strong></p>
            {checkoutOpen ? (
              <form className="checkout-form" onSubmit={placeOrder} aria-busy={placingOrder}>
                <p className="checkout-note">Demo checkout — no real payment is charged.</p>
                <div className="checkout-field">
                  <label htmlFor="checkout-name">Full name</label>
                  <input id="checkout-name" name="name" autoComplete="name" maxLength={120} required disabled={placingOrder} />
                </div>
                <div className="checkout-field">
                  <label htmlFor="checkout-email">Email address</label>
                  <input id="checkout-email" name="email" type="email" autoComplete="email" maxLength={254} required disabled={placingOrder} />
                </div>
                <div className="checkout-field">
                  <label htmlFor="checkout-address">Shipping address</label>
                  <input id="checkout-address" name="address" autoComplete="street-address" maxLength={200} required disabled={placingOrder} />
                </div>
                <div className="bag-summary-actions">
                  <button className="button" type="submit" disabled={placingOrder}>
                    {placingOrder ? 'Placing order...' : 'Place Order'}
                  </button>
                  <button className="button button-outline" type="button" disabled={placingOrder} onClick={() => setCheckoutOpen(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="bag-summary-actions">
                <button className="button" type="button" onClick={() => setCheckoutOpen(true)}>Checkout</button>
                <Link className="button button-outline" to="/shop">Continue Shopping</Link>
              </div>
            )}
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
