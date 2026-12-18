import { Link } from 'react-router'
import { Brand } from '../Brand/Brand'
import styles from './Footer.module.css'

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.identity}>
          <Brand />
          <p>Everyday essentials, thoughtfully selected.</p>
        </div>
        <div>
          <h2>Explore</h2>
          <Link to="/">Home</Link>
          <Link to="/products">Catalog preview</Link>
        </div>
        <div>
          <h2>More to come</h2>
          <p>Accounts, cart and checkout are not available yet.</p>
          <p>Product images are illustrative. Nothing is available to purchase here.</p>
        </div>
      </div>
    </footer>
  )
}
