import { MemoryRouter } from 'react-router'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { Header } from './Header'

it('labels search as unavailable and lets keyboard users bypass both disabled controls', async () => {
  const user = userEvent.setup()
  render(
    <MemoryRouter>
      <Header />
    </MemoryRouter>,
  )
  const search = within(screen.getByRole('search', { name: /product search.*coming soon/i }))
  expect(
    search.getByRole('searchbox', { name: /search products and categories.*coming soon/i }),
  ).toBeDisabled()
  expect(search.getByRole('button', { name: 'Search' })).toBeDisabled()

  await user.tab()
  expect(screen.getByRole('link', { name: 'CommerceFlow home' })).toHaveFocus()
  await user.tab()
  expect(screen.getByRole('link', { name: 'Explore products' })).toHaveFocus()
})
