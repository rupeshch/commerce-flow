import type { ReactNode } from 'react'
import { Header } from '../components/Header/Header'
import { Navigation } from '../components/Navigation/Navigation'
import { Footer } from '../components/Footer/Footer'
import styles from './StorefrontLayout.module.css'

interface StorefrontLayoutProps {
  children: ReactNode
}

export function StorefrontLayout({
  children,
}: StorefrontLayoutProps) {
  return (
    <div className={styles.layout}>
      <a className={styles.skipLink} href="#main-content">
        Skip to main content
      </a>

      <Header />

      <Navigation />

      <main id="main-content" tabIndex={-1} className={styles.content}>
        {children}
      </main>

      <Footer />
    </div>
  )
}
