import { Button } from '../../components/Button/Button'
import { EmptyState, ErrorState, LoadingState } from '../../components/Feedback/Feedback'
import headphones from '../../assets/headphones.jpg'
import backpack from '../../assets/backpack.jpg'
import bottle from '../../assets/bottle.jpg'
import sneakers from '../../assets/sneakers.jpg'
import { catalogPreview } from './fixtures/catalogPreview'
import styles from './CatalogPreview.module.css'

const categories = [
  { category: 'Electronics', image: headphones },
  { category: 'Bags & travel', image: backpack },
  { category: 'Home & living', image: bottle },
  { category: 'Footwear', image: sneakers },
]

const sampleMoney = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export function CatalogPreview() {
  return (
    <>
      <section className={styles.section} aria-labelledby="categories-title">
        <div className={styles.heading}>
          <h2 id="categories-title">Shop by category</h2>
          <p>Find what fits your day. Category browsing is coming soon.</p>
        </div>
        <ul className={styles.categories}>
          {categories.map((sample) => (
            <li className={styles.category} key={sample.category}>
              <img src={sample.image} alt="" width="60" height="60" loading="lazy" />
              <div>
                <h3>{sample.category}</h3>
                <p>Coming soon</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section
        id="catalog"
        tabIndex={-1}
        className={styles.section}
        aria-labelledby="catalog-title"
      >
        <div className={styles.heading}>
          <h2 id="catalog-title">Explore our selection</h2>
          <p>Live catalog, product details and purchasing are not available yet.</p>
        </div>
        {import.meta.env.DEV && import.meta.env.CF_FIXTURES ? (
          <>
            <p className={styles.previewNotice}>
              Design samples only · Illustrative base prices in INR, not live offers.
            </p>
            <div className={styles.products}>
              {catalogPreview.map((sample) => (
                <article key={sample.name} className={styles.card}>
                  <div className={styles.photo}>
                    <img
                      src={sample.image}
                      alt={sample.name}
                      width="512"
                      height="512"
                      loading="lazy"
                    />
                  </div>
                  <div className={styles.cardBody}>
                    <p className={styles.meta}>{sample.category}</p>
                    <h3>{sample.name}</h3>
                    <p className={styles.price}>
                      <span className="visually-hidden">Sample base price: </span>
                      {sampleMoney.format(sample.samplePrice)}
                    </p>
                    <Button disabled>Details coming soon</Button>
                  </div>
                </article>
              ))}
            </div>
            <details className={styles.feedbackPreview}>
              <summary>Preview loading, empty and error feedback</summary>
              <p>
                Development examples only. These do not make requests or report a real service
                failure.
              </p>
              <div className={styles.feedbackGrid}>
                <LoadingState description="Example: waiting for product information. No request is in progress." />
                <EmptyState
                  title="No matching products"
                  description="Example: a future search could show this message when no products match. Search is not available yet."
                />
                <ErrorState description="Example: product information could not be retrieved. No request was made and no changes were saved." />
              </div>
            </details>
          </>
        ) : (
          <EmptyState />
        )}
      </section>
    </>
  )
}
