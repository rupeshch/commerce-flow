import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { CatalogPreview } from './CatalogPreview'

it('presents categories as coming soon without offering navigation or filtering', () => {
  render(<CatalogPreview />)
  const categories = within(screen.getByRole('region', { name: 'Shop by category' }))
  expect(categories.getByRole('heading', { name: 'Electronics' })).toBeVisible()
  for (const item of categories.getAllByRole('listitem')) {
    expect(item).toHaveTextContent(/coming soon/i)
  }
  expect(categories.queryByRole('link')).not.toBeInTheDocument()
  expect(categories.queryByRole('button')).not.toBeInTheDocument()
})

it('clearly labels development samples and disables every product action', () => {
  render(<CatalogPreview />)
  expect(screen.getByText(/design samples only.*not live offers/i)).toBeVisible()
  const cards = screen.getAllByRole('article')
  expect(cards).toHaveLength(4)
  for (const card of cards) {
    const product = within(card)
    const title = product.getByRole('heading', { level: 3 })
    expect(product.getByRole('img')).toHaveAccessibleName(title.textContent!)
    expect(card).toHaveTextContent(/sample base price: ₹[\d,]+/i)
    expect(product.getByRole('button', { name: 'Details coming soon' })).toBeDisabled()
    expect(product.queryByRole('link')).not.toBeInTheDocument()
  }
})

it('opens and closes the development feedback examples', async () => {
  const user = userEvent.setup()
  render(<CatalogPreview />)
  const toggle = screen.getByText(/preview loading, empty and error feedback/i)
  const explanation = screen.getByText(/development examples only/i)
  expect(explanation).not.toBeVisible()
  await user.click(toggle)
  expect(explanation).toBeVisible()
  expect(screen.getByRole('status')).toBeVisible()
  expect(screen.getByRole('heading', { name: 'No matching products' })).toBeVisible()
  expect(screen.getByRole('alert')).toHaveTextContent(/no request was made/i)
  await user.click(toggle)
  expect(explanation).not.toBeVisible()
})

it('shows only the unavailable state in production without sample offers or diagnostics', () => {
  vi.stubEnv('DEV', false)
  render(<CatalogPreview />)
  const catalog = within(screen.getByRole('region', { name: 'Explore our selection' }))
  expect(catalog.getByRole('heading', { name: 'The collection is on its way' })).toBeVisible()
  expect(catalog.getByText(/purchasing are not available yet/i)).toBeVisible()
  expect(catalog.queryByRole('article')).not.toBeInTheDocument()
  expect(catalog.queryByText(/sample base price/i)).not.toBeInTheDocument()
  expect(catalog.queryByText(/preview loading, empty and error feedback/i)).not.toBeInTheDocument()
  expect(catalog.queryByRole('button')).not.toBeInTheDocument()
})
