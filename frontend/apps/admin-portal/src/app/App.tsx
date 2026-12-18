import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { AdminLayout } from '../layouts/AdminLayout'
import { Feedback } from '../components/Feedback/Feedback'
import { PageHeader } from '../components/PageHeader/PageHeader'
import { NotFoundPage } from '../pages/NotFoundPage'
import { AppProviders } from './AppProviders'

// Keep the sample tables and their assets out of every production build.
const previews =
  import.meta.env.DEV && import.meta.env.CF_FIXTURES
    ? {
        Products: lazy(async () => ({
          default: (await import('../pages/products/ProductsPage')).ProductsPage,
        })),
        Categories: lazy(async () => ({
          default: (await import('../pages/categories/CategoriesPage')).CategoriesPage,
        })),
      }
    : null

function CatalogPage({ title }: { title: 'Products' | 'Categories' }) {
  const Preview = previews?.[title]
  if (!import.meta.env.DEV || !Preview) {
    return (
      <>
        <PageHeader title={title} description="Catalog access is unavailable." />
        <Feedback state="empty" message="The admin portal is not connected to a live catalog." />
      </>
    )
  }

  return (
    <Suspense fallback={<Feedback state="loading" message="Loading catalog preview…" />}>
      <Preview />
    </Suspense>
  )
}

export default function App() {
  return (
    <AppProviders>
      <Routes>
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="/products" replace />} />
          <Route path="products" element={<CatalogPage title="Products" />} />
          <Route path="categories" element={<CatalogPage title="Categories" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AppProviders>
  )
}
