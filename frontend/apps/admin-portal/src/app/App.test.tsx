import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import App from './App'

it('supports skipping navigation and switching catalog sections with the keyboard', async () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  }))
  const user = userEvent.setup()
  render(<App />)

  expect(screen.getByRole('banner')).toHaveTextContent('Sample data')
  expect(screen.queryByRole('button', { name: 'Open navigation' })).toBeNull()
  await user.tab()
  const skip = screen.getByRole('link', { name: 'Skip to main content' })
  expect(skip).toHaveFocus()
  expect(skip).toHaveAttribute('href', '#' + screen.getByRole('main').id)
  const nav = within(screen.getByRole('navigation', { name: 'Admin navigation' }))
  expect(nav.getByRole('button', { name: 'Inventory' })).toBeDisabled()
  await user.tab()
  expect(nav.getByRole('button', { name: 'Products', current: 'page' })).toHaveFocus()
  await user.tab()
  await user.keyboard('{Enter}')
  expect(screen.getByRole('heading', { name: 'Categories', level: 1 })).toBeVisible()
  expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Categories')
  expect(nav.getByRole('button', { name: 'Categories', current: 'page' })).toHaveFocus()
  await user.click(nav.getByRole('button', { name: 'Products' }))
  expect(screen.getByRole('heading', { name: 'Products' })).toBeVisible()
})

it('dismisses mobile navigation on Escape, close and selection, returning focus to the menu', async () => {
  const user = userEvent.setup()
  render(<App />)
  const toggle = screen.getByRole('button', { name: 'Open navigation' })
  for (const action of ['Escape', 'Close navigation', 'Categories']) {
    await user.click(toggle)
    const nav = screen.getByRole('navigation', { name: 'Admin navigation' })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    if (action === 'Escape') await user.keyboard('{Escape}')
    else await user.click(screen.getByRole('button', { name: action }))
    await waitFor(() => expect(nav).not.toBeInTheDocument())
    expect(toggle).toHaveFocus()
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  }
  expect(screen.getByRole('heading', { name: 'Categories' })).toBeVisible()
})
