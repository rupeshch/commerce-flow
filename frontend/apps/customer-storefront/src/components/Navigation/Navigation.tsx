import { NavLink } from 'react-router'
import styles from './Navigation.module.css'

export function Navigation() {
  return (
    <nav className={styles.navigation} aria-label="Storefront">
      <ul className={styles.items}>
        <li>
          <NavLink to="/">Home</NavLink>
        </li>
        <li>
          <NavLink to="/products">Catalog preview</NavLink>
        </li>
        {['Electronics', 'Bags & travel', 'Home & living', 'Footwear'].map((category) => (
          <li key={category}>
            <span aria-disabled="true">
              {category} <small>Coming soon</small>
            </span>
          </li>
        ))}
      </ul>
    </nav>
  )
}
