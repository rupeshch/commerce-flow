import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { CategoriesPage } from './CategoriesPage'

it('finds categories by name, shows product counts and resets an empty search', async () => {
  const user = userEvent.setup()
  render(<CategoriesPage />)
  const search = screen.getByRole('searchbox', { name: 'Search categories' })
  await user.type(search, 'BAGS{Enter}')
  const table = within(screen.getByRole('table', { name: 'Categories' }))
  expect(table.getByRole('row', { name: /Bags & travel/ })).toHaveTextContent('2')
  expect(table.queryByText('Electronics')).toBeNull()
  await user.type(search, 'xyz{Enter}')
  expect(screen.getByRole('status')).toHaveTextContent('No categories found')
  await user.click(screen.getByRole('button', { name: 'Reset' }))
  expect(search).toHaveValue('')
  expect(screen.getByText('Electronics')).toBeVisible()
})
