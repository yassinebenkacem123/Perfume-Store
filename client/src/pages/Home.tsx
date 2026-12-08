import { useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { CatalogStatus } from '../components/CatalogStatus'
import { PerfumeCard } from '../components/PerfumeCard'
import { articles } from '../data/articles'
import { useStore } from '../data/useStore'

export function Home() {
  const articleList = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const { perfumes, catalogStatus } = useStore()
  const featured = perfumes.filter((perfume) => perfume.featured)

  function scrollArticles(direction: number) {
    const list = articleList.current
    if (list) list.scrollBy({ left: direction * list.clientWidth, behavior: reduceMotion ? 'instant' : 'smooth' })
  }

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1>Elevate Your Spirit with Victory Scented Fragrances!</h1>
            <p>Discover a signature fragrance for the moments worth celebrating.</p>
            <Link className="button" to="/shop">Shop Now</Link>
          </div>
          <div className="hero-art">
            <img src="/images/hero-fragrance.webp" alt="An ornate amber fragrance decanter lit from below" fetchPriority="high" width="850" height="1275" />
          </div>
        </div>
      </section>
      <section id="about" tabIndex={-1} className="welcome">
        <div className="container welcome-copy">
          <h2>Welcome to ParfumStore</h2>
          <p>Our Victory Scented collection celebrates the moments that make you. From bright florals to deep ambers, each fragrance tells a different story. Explore the collection and find a scent that feels like yours.</p>
        </div>
      </section>
      <section className="values">
        <img src="/images/values.webp" alt="Crystal perfume bottle framed by flowers and greenery" width="640" height="640" loading="lazy" />
        <div className="values-copy">
          <h2>Our Values</h2>
          <p>We choose fragrances for their character, their ingredients, and the way they unfold on skin. We believe the best scent is the one you make your own.</p>
        </div>
      </section>
      <section className="container section-space" aria-labelledby="bestsellers">
        <h2 id="bestsellers" className="section-title">Best Sellers</h2>
        <CatalogStatus />
        {catalogStatus === 'ready' && <div className="product-grid">
          {featured.slice(0, 4).map((perfume) => <PerfumeCard key={perfume.id} perfume={perfume} />)}
          {featured.length === 0 && <p>No featured fragrances are available right now.</p>}
        </div>}
        <div className="center-action"><Link className="button button-outline" to="/shop">View All Fragrances</Link></div>
      </section>
      <section id="services" tabIndex={-1} className="feature">
        <div className="container feature-inner">
          <div>
            <h2>Find Your Signature Scent</h2>
            <p>Explore our fragrance families, from airy citrus to rich woods, and find a scent to wear your way.</p>
            <Link className="button" to="/shop">Explore the Collection</Link>
          </div>
        </div>
      </section>
      <section id="journal" tabIndex={-1} className="container section-space">
        <h2 className="section-title">Latest Articles</h2>
        <div className="article-grid" id="article-list" ref={articleList}>
          {articles.map((article) => (
            <article key={article.slug} className="journal-card">
              <Link to={`/journal/${article.slug}`} tabIndex={-1} aria-hidden="true">
                <img src={article.image} alt="" width="640" height="640" loading="lazy" />
              </Link>
              <h3>{article.title}</h3>
              <p>{article.summary}</p>
              <Link className="button button-outline" to={`/journal/${article.slug}`} aria-label={`Read ${article.title}`}>Read More</Link>
            </article>
          ))}
        </div>
        <div className="article-controls" aria-label="Browse articles" role="group">
          <button className="icon-button" type="button" aria-label="Previous article" aria-controls="article-list" onClick={() => scrollArticles(-1)}><ChevronLeft /></button>
          <button className="icon-button" type="button" aria-label="Next article" aria-controls="article-list" onClick={() => scrollArticles(1)}><ChevronRight /></button>
        </div>
      </section>
    </>
  )
}
