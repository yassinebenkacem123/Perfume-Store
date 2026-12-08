import { Route, Routes } from 'react-router-dom'
import { StoreLayout } from './components/StoreLayout'
import { Account } from './pages/Account'
import { Home } from './pages/Home'
import { Article, Bag, Catalog, MissingPage, Product } from './pages/Store'

export default function App() {
  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Catalog />} />
        <Route path="shop/:id" element={<Product />} />
        <Route path="bag" element={<Bag />} />
        <Route path="login" element={<Account key="login" mode="login" />} />
        <Route path="register" element={<Account key="register" mode="register" />} />
        <Route path="journal/:slug" element={<Article />} />
        <Route path="*" element={<MissingPage />} />
      </Route>
    </Routes>
  )
}
