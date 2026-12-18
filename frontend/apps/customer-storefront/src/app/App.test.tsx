import { MemoryRouter } from 'react-router'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import App from './App'

it('gives keyboard users a skip link to the main homepage content', async () => {
  const user = userEvent.setup()
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  )
  const main = screen.getByRole('main')
  await user.tab()
  const skip = screen.getByRole('link', { name: 'Skip to main content' })
  expect(skip).toHaveFocus()
  expect(skip).toHaveAttribute('href', '#main-content')
  expect(document.getElementById('main-content')).toBe(main)
  main.focus()
  expect(main).toHaveFocus()
  expect(within(main).getByRole('heading', { level: 1 })).toHaveTextContent(
    /good things for everyday living/i,
  )
  expect(within(main).getByRole('img', { name: /illustrative design sample/i })).toBeVisible()
})

it('connects the header, navigation, hero and footer to real page destinations', () => {
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  )
  const header = screen.getByRole('banner')
  const nav = screen.getByRole('navigation', { name: 'Storefront' })
  const footer = screen.getByRole('contentinfo')
  const catalog = screen.getByRole('region', { name: 'Explore our selection' })
  expect(document.getElementById('home')).toBe(header)
  expect(document.getElementById('catalog')).toBe(catalog)
  for (const area of [nav, footer]) {
    expect(within(area).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
    expect(within(area).getByRole('link', { name: 'Catalog preview' })).toHaveAttribute(
      'href',
      '/products',
    )
  }
  expect(within(header).getByRole('link', { name: 'CommerceFlow home' })).toHaveAttribute(
    'href',
    '/',
  )
  expect(within(header).getByRole('link', { name: 'Explore products' })).toHaveAttribute(
    'href',
    '/products',
  )
  expect(screen.getByRole('link', { name: 'View collection preview' })).toHaveAttribute(
    'href',
    '/products',
  )
  expect(within(nav).queryByRole('link', { name: /electronics/i })).not.toBeInTheDocument()
  expect(footer).toHaveTextContent(/cart and checkout are not available/i)
})

it('navigates to Products and home with current links and a persistent shell', async () => {
  const user = userEvent.setup()
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  )
  const nav = within(screen.getByRole('navigation', { name: 'Storefront' }))
  expect(nav.getByRole('link', { current: 'page' })).toHaveTextContent('Home')
  await user.click(screen.getByRole('link', { name: 'View collection preview' }))
  expect(screen.getByRole('heading', { level: 1, name: 'Products' })).toBeVisible()
  expect(screen.getByRole('main')).toHaveFocus()
  expect(nav.getByRole('link', { current: 'page' })).toHaveAttribute('href', '/products')
  expect(screen.getAllByRole('article')).toHaveLength(4)
  await user.click(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Home' }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/everyday living/i)
})

it('offers a way home from unknown paths within the storefront layout', async () => {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/unknown']}>
      <App />
    </MemoryRouter>,
  )
  expect(screen.getByRole('banner')).toBeVisible()
  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Return home' }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/everyday living/i)
})
