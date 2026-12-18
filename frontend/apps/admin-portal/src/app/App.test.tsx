import { MemoryRouter } from 'react-router'
import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import App from './App'

it(
  'supports skipping navigation and switching catalog sections with the keyboard',
  { timeout: 15_000 },
  async () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'Products' })).toBeVisible()
    expect(screen.getByRole('banner')).toHaveTextContent('Sample data')
    expect(screen.queryByRole('button', { name: 'Open navigation' })).toBeNull()
    await user.tab()
    const skip = screen.getByRole('link', { name: 'Skip to main content' })
    expect(skip).toHaveFocus()
    expect(skip).toHaveAttribute('href', '#' + screen.getByRole('main').id)
    const nav = within(screen.getByRole('navigation', { name: 'Admin navigation' }))
    expect(nav.getByRole('button', { name: 'Inventory' })).toBeDisabled()
    await user.tab()
    expect(nav.getByRole('link', { name: 'Products', current: 'page' })).toHaveFocus()
    await user.tab()
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('heading', { name: 'Categories', level: 1 })).toBeVisible()
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Categories')
    expect(nav.getByRole('link', { name: 'Categories', current: 'page' })).toHaveFocus()
    await user.click(nav.getByRole('link', { name: 'Products' }))
    expect(screen.getByRole('heading', { name: 'Products' })).toBeVisible()
  },
)

it(
  'dismisses mobile navigation on Escape, close and selection, returning focus to the menu',
  { timeout: 15_000 },
  async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    )
    const toggle = screen.getByRole('button', { name: 'Open navigation' })
    for (const action of ['Escape', 'Close navigation', 'Categories']) {
      await user.click(toggle)
      const nav = screen.getByRole('navigation', { name: 'Admin navigation' })
      expect(toggle).toHaveAttribute('aria-expanded', 'true')
      if (action === 'Escape') await user.keyboard('{Escape}')
      else
        await user.click(
          screen.getByRole(action === 'Categories' ? 'link' : 'button', { name: action }),
        )
      await waitFor(() => expect(nav).not.toBeInTheDocument())
      expect(toggle).toHaveFocus()
      expect(toggle).toHaveAttribute('aria-expanded', 'false')
    }
    expect(await screen.findByRole('heading', { name: 'Categories' })).toBeVisible()
  },
)

it('keeps the admin layout on unknown URLs and links back to Products', async () => {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/unknown']}>
      <App />
    </MemoryRouter>,
  )
  expect(screen.getByRole('banner')).toBeVisible()
  expect(
    within(screen.getByRole('main')).getByRole('heading', { name: 'Page not found' }),
  ).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Return to products' }))
  expect(await screen.findByRole('table', { name: 'Products' })).toBeVisible()
})

it.each(['/products', '/categories'])(
  'withholds fixtures and identity on production deep links to %s',
  (path) => {
    vi.stubEnv('DEV', false)
    render(
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1 }).textContent?.toLowerCase()).toBe(path.slice(1))
    expect(screen.getByRole('status')).toHaveTextContent(/not connected/i)
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.queryByRole('search')).toBeNull()
    expect(screen.queryByText(/sample data|admin preview/i)).toBeNull()
  },
)
