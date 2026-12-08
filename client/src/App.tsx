import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { ToastContainer } from 'react-toastify/unstyled'
import { StoreLayout } from './components/StoreLayout'
import { Account } from './pages/Account'
import { Home } from './pages/Home'
import { Article, Bag, Catalog, MissingPage, Product } from './pages/Store'

const Admin = lazy(() => import('./pages/Admin'))

export default function App() {
  return (
    <>
      <Routes>
        <Route element={<StoreLayout />}>
          <Route index element={<Home />} />
          <Route path="shop" element={<Catalog />} />
          <Route path="shop/:id" element={<Product />} />
          <Route path="bag" element={<Bag />} />
          <Route path="login" element={<Account key="login" mode="login" />} />
          <Route path="register" element={<Account key="register" mode="register" />} />
          <Route path="admin" element={<Suspense fallback={<p className="container section-space" role="status">Loading dashboard…</p>}><Admin /></Suspense>} />
          <Route path="journal/:slug" element={<Article />} />
          <Route path="*" element={<MissingPage />} />
        </Route>
      </Routes>
      <ToastContainer
        aria-label="Notifications"
        position="top-right"
        theme="dark"
        role="status"
        autoClose={4500}
        hideProgressBar
        limit={3}
      />
    </>
  )
}
