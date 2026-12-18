import { Link } from 'react-router'
import { Brand } from '../Brand/Brand'
import { Button } from '../Button/Button'
import { TextInput } from '../TextInput/TextInput'
import styles from './Header.module.css'

export function Header() {
  return (
    <header id="home" className={styles.header}>
      <div className={styles.inner}>
        <Brand />
        <div className={styles.search} role="search" aria-label="Product search — coming soon">
          <TextInput
            type="search"
            label="Search products and categories — coming soon"
            hideLabel
            placeholder="Product search coming soon"
            disabled
          />
          <Button disabled>Search</Button>
        </div>
        <Link className={styles.explore} to="/products">
          Explore products <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </header>
  )
}
