import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { ProductsPage } from './ProductsPage'

it('shows the base price, variant count and readable active status', () => {
  render(<ProductsPage />)
  const table = within(screen.getByRole('table', { name: 'Products' }))
  const row = within(table.getByRole('row', { name: /Studio wireless headphones/ }))
  expect(row.getByText('₹3,999')).toBeVisible()
  expect(row.getByText('Active')).toBeVisible()
  expect(row.getByText('2 variants')).toBeVisible()
})

it('shows inactive products on page two and returns to page one for a variant SKU search', async () => {
  const user = userEvent.setup()
  render(<ProductsPage />)
  const table = within(screen.getByRole('table', { name: 'Products' }))
  await user.click(screen.getByRole('button', { name: /go to page 2/i }))
  expect(table.getByRole('row', { name: /City laptop backpack/ })).toHaveTextContent('Inactive')
  expect(screen.getByRole('status')).toHaveTextContent('Showing 7–9 of 9')
  await user.type(screen.getByRole('searchbox'), 'cf-aud-001-stn{Enter}')
  expect(table.getByRole('row', { name: /Studio wireless headphones/ })).toBeVisible()
  expect(screen.getByRole('status')).toHaveTextContent('Showing 1–1 of 1')
})

it('combines category and status filters and recovers from empty results', async () => {
  const user = userEvent.setup()
  render(<ProductsPage />)
  const apply = screen.getByRole('button', { name: 'Apply' })
  const category = screen.getByRole('combobox', { name: 'Category' })
  const status = screen.getByRole('combobox', { name: 'Status' })
  await user.selectOptions(status, 'Inactive')
  await user.click(apply)
  expect(screen.getByRole('status')).toHaveTextContent('Showing 1–1 of 1')
  await user.selectOptions(category, 'Footwear')
  await user.click(apply)
  expect(screen.getByRole('status')).toHaveTextContent('No products found')
  await user.click(screen.getByRole('button', { name: 'Reset' }))
  expect(category).toHaveValue('')
  expect(status).toHaveValue('')
  expect(screen.getByRole('status')).toHaveTextContent('Showing 1–6 of 9')
})
