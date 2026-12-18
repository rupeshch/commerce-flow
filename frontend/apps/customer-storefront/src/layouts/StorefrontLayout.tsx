import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router'
import { Header } from '../components/Header/Header'
import { Navigation } from '../components/Navigation/Navigation'
import { Footer } from '../components/Footer/Footer'
import styles from './StorefrontLayout.module.css'

export function StorefrontLayout() {
  const location = useLocation()
  const previousKey = useRef(location.key)
  const main = useRef<HTMLElement>(null)

  useEffect(() => {
    if (previousKey.current !== location.key && !location.hash) {
      main.current?.focus({ preventScroll: true })
      document.documentElement.scrollIntoView?.()
    }
    previousKey.current = location.key
  }, [location])

  return (
    <div className={styles.layout}>
      <a className={styles.skipLink} href="#main-content">
        Skip to main content
      </a>

      <Header />

      <Navigation />

      <main ref={main} id="main-content" tabIndex={-1} className={styles.content}>
        <Outlet />
      </main>

      <Footer />
    </div>
  )
}
