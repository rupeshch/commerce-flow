import { Route, Routes } from 'react-router'
import { StorefrontLayout } from '../layouts/StorefrontLayout'
import { HomePage } from '../pages/home/HomePage'
import { ProductsPage } from '../pages/products/ProductsPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { AppProviders } from './AppProviders'

export default function App() {
  return (
    <AppProviders>
      <Routes>
        <Route element={<StorefrontLayout />}>
          <Route index element={<HomePage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AppProviders>
  )
}
