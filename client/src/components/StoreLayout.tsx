import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Heart, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { toast } from 'react-toastify/unstyled'
import type { StoreState } from '../data/useStore'
import { catalogApi } from '../services/catalogApi'
import type { Brand, Category, Perfume } from '../types/catalog'

const navigation = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/#about', label: 'About us' },
  { to: '/#services', label: 'Services' },
  { to: '/#journal', label: 'Blog' },
]

function readStorage(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

function loadBag() {
  const saved = readStorage('parfumstore-bag-v2')
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {}
  const entries = saved as Record<string, unknown>
  const bag: Record<number, number> = {}
  for (const [id, quantity] of Object.entries(entries)) {
    if (/^[1-9]\d*$/.test(id) && typeof quantity === 'number' && Number.isSafeInteger(quantity) && quantity > 0) {
      bag[Number(id)] = quantity
    }
  }
  return bag
}

function loadFavorites() {
  const saved = readStorage('parfumstore-favorites-v2')
  return Array.isArray(saved) ? saved.filter((id): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id > 0) : []
}

function Header({ count }: { count: number }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const current = location.pathname + location.hash
  const accountActive = location.pathname === '/login' || location.pathname === '/register'

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link className="wordmark" to="/" onClick={() => setMenuOpen(false)}>ParfumStore</Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {navigation.map(({ to, label }) => (
            <Link key={to} to={to} aria-current={current === to ? 'page' : undefined}>{label}</Link>
          ))}
        </nav>
        <div className="header-actions">
          <Link className="icon-button" to="/shop?search=1" aria-label="Search perfumes" onClick={() => setMenuOpen(false)}><Search /></Link>
          <Link className="icon-button account-link" to="/login" aria-label="Account" aria-current={accountActive ? 'location' : undefined} onClick={() => setMenuOpen(false)}><UserRound /></Link>
          <Link className="icon-button" to="/shop?saved=1" aria-label="Saved perfumes" onClick={() => setMenuOpen(false)}><Heart /></Link>
          <Link className="icon-button bag-link" to="/bag" aria-label={`Shopping bag, ${count} items`} onClick={() => setMenuOpen(false)}>
            <ShoppingBag />{count > 0 && <span aria-hidden="true">{count}</span>}
          </Link>
          <button type="button" className="icon-button menu-toggle" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls={menuOpen ? 'mobile-navigation' : undefined} onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {menuOpen && (
          <motion.nav id="mobile-navigation" className="mobile-nav container" aria-label="Mobile navigation"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setMenuOpen(false)
                document.querySelector<HTMLButtonElement>('.menu-toggle')?.focus()
              }
            }}>
            {navigation.map(({ to, label }) => (
              <Link key={to} to={to} aria-current={current === to ? 'page' : undefined} onClick={() => setMenuOpen(false)}>{label}</Link>
            ))}
            <Link to="/login" aria-current={accountActive ? 'location' : undefined} onClick={() => setMenuOpen(false)}>Account</Link>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}

function Footer() {
  function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = new FormData(event.currentTarget).get('email')
    if (typeof email !== 'string') return
    try {
      localStorage.setItem('parfumstore-newsletter', email.trim())
      event.currentTarget.reset()
      toast.success('Newsletter preference saved on this device.', { toastId: 'newsletter-saved' })
    } catch {
      toast.error('Could not save your newsletter preference.', { role: 'alert', toastId: 'newsletter-error' })
    }
  }

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div><Link className="wordmark" to="/">ParfumStore</Link><p>Fine fragrances with a lasting impression.</p>
            <form className="newsletter" onSubmit={subscribe}>
              <label htmlFor="newsletter-email">Newsletter</label>
              <div><input type="email" id="newsletter-email" name="email" autoComplete="email" placeholder="Email address" required /><button className="button" type="submit">Sign Up</button></div>
            </form>
          </div>
          <div><h2>Shop</h2><Link to="/shop">All fragrances</Link><Link to="/shop?saved=1">Saved perfumes</Link><Link to="/bag">Shopping bag</Link></div>
          <div><h2>Explore</h2><Link to="/#about">About us</Link><Link to="/#services">Services</Link><Link to="/#journal">Latest articles</Link></div>
        </div>
        <p className="copyright">© {new Date().getFullYear()} ParfumStore</p>
      </div>
    </footer>
  )
}

export function StoreLayout() {
  const [catalog, setCatalog] = useState<{ perfumes: Perfume[]; brands: Brand[]; categories: Category[] }>({
    perfumes: [], brands: [], categories: [],
  })
  const [catalogStatus, setCatalogStatus] = useState<StoreState['catalogStatus']>('loading')
  const [catalogRevision, setCatalogRevision] = useState(0)
  const [favorites, setFavorites] = useState(loadFavorites)
  const [bag, setBag] = useState(loadBag)
  const { pathname, hash } = useLocation()

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    Promise.all([catalogApi.listPerfumes(signal), catalogApi.listBrands(signal), catalogApi.listCategories(signal)])
      .then(([perfumes, brands, categories]) => {
        if (!signal.aborted) {
          setCatalog({ perfumes, brands, categories })
          setCatalogStatus('ready')
        }
      })
      .catch(() => { if (!signal.aborted) setCatalogStatus('error') })
    return () => controller.abort()
  }, [catalogRevision])

  useEffect(() => {
    try {
      localStorage.setItem('parfumstore-favorites-v2', JSON.stringify(favorites))
      localStorage.setItem('parfumstore-bag-v2', JSON.stringify(bag))
    } catch {
      // Shopping state remains available for the current session.
    }
  }, [favorites, bag])

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1))
      target?.scrollIntoView()
      target?.focus({ preventScroll: true })
    } else {
      window.scrollTo(0, 0)
      document.getElementById('main')?.focus({ preventScroll: true })
    }
  }, [pathname, hash])

  const availableBag: Record<number, number> = {}
  for (const { id, stock } of catalog.perfumes) {
    if (bag[id] > 0 && stock > 0) availableBag[id] = Math.min(bag[id], stock)
  }

  const store: StoreState = {
    ...catalog,
    catalogStatus,
    refreshCatalog: () => {
      setCatalogStatus('loading')
      setCatalogRevision((revision) => revision + 1)
    },
    favorites,
    bag: availableBag,
    toggleFavorite: (id) => {
      const wasSaved = favorites.includes(id)
      setFavorites((saved) => saved.includes(id) ? saved.filter((item) => item !== id) : [...saved, id])
      toast.success(wasSaved ? 'Fragrance removed from favorites.' : 'Fragrance saved to favorites.', {
        toastId: `favorite-${id}-${wasSaved}`,
      })
    },
    setQuantity: (id, quantity) => {
      const perfume = catalog.perfumes.find((item) => item.id === id)
      if (!perfume || !Number.isInteger(quantity)) return
      setBag((current) => {
        const next = { ...current }
        if (quantity <= 0) delete next[id]
        else next[id] = Math.min(quantity, perfume.stock)
        return next
      })
    },
    clearBag: () => setBag({}),
  }

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header count={Object.values(availableBag).reduce((total, quantity) => total + quantity, 0)} />
      <main id="main" tabIndex={-1}><Outlet context={store} /></main>
      <Footer />
    </>
  )
}
