import { useState } from 'react'
import { CssBaseline, ThemeProvider } from '@mui/material'
import { AdminLayout } from '../layouts/AdminLayout'
import { CategoriesPage } from '../pages/categories/CategoriesPage'
import { ProductsPage } from '../pages/products/ProductsPage'
import { adminTheme } from '../theme/adminTheme'
import type { Section } from '../components/Sidebar/Sidebar'

export default function App() {
  const [section, setSection] = useState<Section>('Products')

  return (
    <ThemeProvider theme={adminTheme}>
      <CssBaseline />
      <AdminLayout section={section} onSelect={setSection}>
        {section === 'Products' ? <ProductsPage /> : <CategoriesPage />}
      </AdminLayout>
    </ThemeProvider>
  )
}
