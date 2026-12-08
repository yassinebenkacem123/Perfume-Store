import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Heart, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { perfumes } from '../data/catalog'
import type { StoreState } from '../data/useStore'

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
  const saved = readStorage('parfumstore-bag')
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {}
  const entries = saved as Record<string, unknown>
  const bag: Record<number, number> = {}
  for (const { id, stock } of perfumes) {
    const quantity = entries[id]
    if (typeof quantity === 'number' && Number.isInteger(quantity) && quantity > 0) {
      bag[id] = Math.min(stock, quantity)
    }
  }
  return bag
}

function loadFavorites() {
  const saved = readStorage('parfumstore-favorites')
  return Array.isArray(saved) ? perfumes.filter(({ id }) => saved.includes(id)).map(({ id }) => id) : []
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
          <Link className="icon-button account-link" to="/login" aria-label="Sign in" aria-current={accountActive ? 'location' : undefined} onClick={() => setMenuOpen(false)}><UserRound /></Link>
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
            <Link to="/login" aria-current={accountActive ? 'location' : undefined} onClick={() => setMenuOpen(false)}>Sign In</Link>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}

function Footer() {
  const [subscriptionStatus, setSubscriptionStatus] = useState('')

  function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = new FormData(event.currentTarget).get('email')
    if (typeof email !== 'string') return
    try {
      localStorage.setItem('parfumstore-newsletter', email.trim())
      event.currentTarget.reset()
      setSubscriptionStatus('Newsletter interest saved on this device.')
    } catch {
      setSubscriptionStatus('This browser could not save your newsletter preference.')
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
              <p role="status">{subscriptionStatus}</p>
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
  const [favorites, setFavorites] = useState(loadFavorites)
  const [bag, setBag] = useState(loadBag)
  const { pathname, hash } = useLocation()

  useEffect(() => {
    try {
      localStorage.setItem('parfumstore-favorites', JSON.stringify(favorites))
      localStorage.setItem('parfumstore-bag', JSON.stringify(bag))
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

  const store: StoreState = {
    favorites,
    bag,
    toggleFavorite: (id) => setFavorites((saved) => saved.includes(id) ? saved.filter((item) => item !== id) : [...saved, id]),
    setQuantity: (id, quantity) => {
      const perfume = perfumes.find((item) => item.id === id)
      if (!perfume || !Number.isInteger(quantity)) return
      setBag((current) => {
        const next = { ...current }
        if (quantity <= 0) delete next[id]
        else next[id] = Math.min(quantity, perfume.stock)
        return next
      })
    },
  }

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header count={Object.values(bag).reduce((total, quantity) => total + quantity, 0)} />
      <main id="main" tabIndex={-1}><Outlet context={store} /></main>
      <Footer />
    </>
  )
}
