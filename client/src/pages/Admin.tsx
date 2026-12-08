import { isAxiosError } from 'axios'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify/unstyled'
import { CatalogStatus } from '../components/CatalogStatus'
import { formatPrice } from '../data/formatPrice'
import { useStore } from '../data/useStore'
import { accountApi } from '../services/accountApi'
import { catalogApi } from '../services/catalogApi'
import type { Perfume, PerfumeInput } from '../types/catalog'
import './admin.css'

function operationError(error: unknown) {
  if (isAxiosError<{ message?: string; fieldErrors?: Record<string, string> }>(error)) {
    const response = error.response
    if (response?.status === 401 || response?.status === 403) {
      return 'Your admin access could not be verified. Sign in again and retry.'
    }
    if (response?.data?.fieldErrors) {
      return Object.values(response.data.fieldErrors).join('. ')
    }
    if (typeof response?.data?.message === 'string') return response.data.message
  }
  return 'Could not save the change. Please try again.'
}

function ProductEditor({ product, busy, cancel, save }: {
  product: Perfume | null
  busy: boolean
  cancel: () => void
  save: (input: PerfumeInput) => void
}) {
  const { brands, categories } = useStore()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    save({
      name: String(data.get('name')).trim(),
      description: String(data.get('description')).trim(),
      price: Number(data.get('price')),
      stock: Number(data.get('stock')),
      volume: Number(data.get('volume')),
      imageUrl: String(data.get('imageUrl')).trim(),
      brandId: Number(data.get('brandId')),
      categoryId: Number(data.get('categoryId')),
      featured: data.has('featured'),
    })
  }

  return (
    <section className="admin-panel">
      <h2>{product ? 'Edit product' : 'New product'}</h2>
      <form onSubmit={submit}>
        <fieldset className="admin-form" disabled={busy}>
          <label className="admin-wide">Name<input name="name" required maxLength={160} defaultValue={product?.name} /></label>
          <label className="admin-wide">Description<textarea name="description" required maxLength={2000} rows={3} defaultValue={product?.description} /></label>
          <label>Price (USD)<input name="price" type="number" min="0.01" max="9999999999.99" step="0.01" required defaultValue={product?.price} /></label>
          <label>Stock<input name="stock" type="number" min="0" max="2147483647" step="1" required defaultValue={product?.stock} /></label>
          <label>Volume (ml)<input name="volume" type="number" min="1" max="2147483647" step="1" required defaultValue={product?.volume} /></label>
          <label>Brand<select name="brandId" required defaultValue={product?.brand.id ?? ''}>
            <option value="" disabled>Select a brand</option>
            {brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
          </select></label>
          <label>Fragrance family<select name="categoryId" required defaultValue={product?.category.id ?? ''}>
            <option value="" disabled>Select a family</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select></label>
          <label className="admin-wide">Image path or URL<input name="imageUrl" required maxLength={2048}
            placeholder="/images/golden-elixir.webp" defaultValue={product?.imageUrl} /></label>
          <label className="admin-wide admin-checkbox"><input name="featured" type="checkbox" defaultChecked={product?.featured} /> Feature on the home page</label>
          <div className="admin-wide admin-actions">
            <button className="button" type="submit">Save product</button>
            <button className="button button-outline" type="button" onClick={cancel}>Cancel</button>
          </div>
        </fieldset>
      </form>
    </section>
  )
}

function AdminProducts() {
  const { perfumes, brands, categories, catalogStatus, refreshCatalog } = useStore()
  const [editor, setEditor] = useState<Perfume | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Perfume | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const editArea = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (editor || deleting) editArea.current?.focus()
  }, [editor, deleting])

  async function mutate(action: () => Promise<unknown>, message: string) {
    setBusy(true)
    setError('')
    try {
      await action()
      toast.success(message)
      setEditor(null)
      setDeleting(null)
      refreshCatalog()
    } catch (failure) {
      setError(operationError(failure))
      toast.error('Product change could not be saved.', { role: 'alert', toastId: 'admin-product-error' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="admin-heading">
        <div><h1>Manage products</h1><p>{perfumes.length} {perfumes.length === 1 ? 'product' : 'products'}</p></div>
        <button className="button" type="button" disabled={busy || catalogStatus !== 'ready' || !brands.length || !categories.length}
          onClick={() => { setError(''); setDeleting(null); setEditor('new') }}>Add product</button>
      </div>
      {catalogStatus === 'ready' && (!brands.length || !categories.length) && <p>At least one brand and fragrance family are required to add a product.</p>}
      {error && <p role="alert" className="admin-error">{error}</p>}
      <div ref={editArea} tabIndex={-1}>
      {editor && (
        <ProductEditor product={editor === 'new' ? null : editor} key={editor === 'new' ? 'new' : editor.id}
          busy={busy} cancel={() => { setEditor(null); setError('') }}
          save={(data) => {
            void mutate(() => editor === 'new' ? catalogApi.createPerfume(data) : catalogApi.updatePerfume(editor.id, data), 'Product saved.')
          }} />
      )}
      {deleting && (
        <section className="admin-panel" aria-labelledby="delete-product">
          <h2 id="delete-product">Delete {deleting.name}?</h2>
          <p>The product will be removed from the storefront.</p>
          <div className="admin-actions">
            <button className="button" type="button" disabled={busy} onClick={() => void mutate(() => catalogApi.deletePerfume(deleting.id), 'Product deleted.')}>Confirm deletion</button>
            <button className="button button-outline" type="button" disabled={busy} onClick={() => { setDeleting(null); setError('') }}>Cancel</button>
          </div>
        </section>
      )}
      </div>
      <CatalogStatus />
      {catalogStatus === 'ready' && (perfumes.length === 0 ? <p>No products yet.</p> : (
        <ul className="admin-products">
          {perfumes.map((product) => (
            <li key={product.id}>
              <img src={product.imageUrl} alt="" width="64" height="64" loading="lazy" />
              <div><Link to={`/shop/${product.id}`}>{product.name}</Link>
                <p>{product.brand.name} · {product.category.name} · {product.volume} ml</p>
                <p>{formatPrice(product.price)} · {product.stock} in stock{product.featured ? ' · Featured' : ''}</p>
              </div>
              <div className="admin-actions">
                <button className="button button-outline" type="button" aria-label={`Edit ${product.name}`} disabled={busy}
                  onClick={() => { setError(''); setDeleting(null); setEditor(product) }}>Edit</button>
                <button className="button button-outline" type="button" aria-label={`Delete ${product.name}`} disabled={busy}
                  onClick={() => { setError(''); setEditor(null); setDeleting(product) }}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      ))}
    </>
  )
}

export default function Admin() {
  const [access, setAccess] = useState<'checking' | 'login' | 'denied' | 'admin' | 'error'>('checking')

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    accountApi.session(signal)
      .then((profile) => { if (!signal.aborted) setAccess(profile ? (profile.admin ? 'admin' : 'denied') : 'login') })
      .catch(() => { if (!signal.aborted) setAccess('error') })
    return () => controller.abort()
  }, [])

  return (
    <section className="container section-space inner-page admin-page">
      {access === 'admin' ? <AdminProducts /> : <>
        <h1>Product dashboard</h1>
        {access === 'checking' && <p role="status">Checking your session…</p>}
        {access === 'error' && <p role="alert">Could not verify your session. Try reloading this page.</p>}
        {access === 'denied' && <p role="alert">This dashboard is available to administrators.</p>}
        {access === 'login' && <Link className="button" to="/login">Sign in to continue</Link>}
      </>}
    </section>
  )
}
