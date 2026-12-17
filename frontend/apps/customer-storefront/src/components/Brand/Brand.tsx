import styles from './Brand.module.css'

export function Brand() {
  return (
    <a className={styles.brand} href="#home" aria-label="CommerceFlow home">
      <span className={styles.mark} aria-hidden="true">C</span>
      <span>Commerce<span className={styles.accent}>Flow</span></span>
    </a>
  )
}
