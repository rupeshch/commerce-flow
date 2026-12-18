import { Link } from 'react-router'
import styles from './Brand.module.css'

export function Brand() {
  return (
    <Link className={styles.brand} to="/" aria-label="CommerceFlow home">
      <span className={styles.mark} aria-hidden="true">
        C
      </span>
      <span>
        Commerce<span className={styles.accent}>Flow</span>
      </span>
    </Link>
  )
}
