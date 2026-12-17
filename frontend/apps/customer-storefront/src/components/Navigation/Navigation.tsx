import styles from './Navigation.module.css'

export function Navigation() {
  return (
    <nav className={styles.navigation} aria-label="Storefront">
      <ul className={styles.items}>
        <li><a href="#home">Home</a></li>
        <li><a href="#catalog">Catalog preview</a></li>
        {['Electronics', 'Bags & travel', 'Home & living', 'Footwear'].map((category) => (
          <li key={category}><span aria-disabled="true">{category} <small>Coming soon</small></span></li>
        ))}
      </ul>
    </nav>
  )
}
