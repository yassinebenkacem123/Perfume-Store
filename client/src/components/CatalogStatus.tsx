import { useStore } from '../data/useStore'

export function CatalogStatus() {
  const { catalogStatus, refreshCatalog } = useStore()
  if (catalogStatus === 'ready') return null
  if (catalogStatus === 'loading') return <p role="status">Loading fragrances…</p>
  return (
    <div className="empty-state">
      <p role="alert">Could not load the catalog.</p>
      <button className="button button-outline" type="button" onClick={refreshCatalog}>Try again</button>
    </div>
  )
}
