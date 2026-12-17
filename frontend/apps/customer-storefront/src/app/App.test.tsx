import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import App from './App'

it('gives keyboard users a skip link to the main homepage content', async () => {
  const user = userEvent.setup()
  render(<App />)
  const main = screen.getByRole('main')
  await user.tab()
  const skip = screen.getByRole('link', { name: 'Skip to main content' })
  expect(skip).toHaveFocus()
  expect(skip).toHaveAttribute('href', '#main-content')
  expect(document.getElementById('main-content')).toBe(main)
  main.focus()
  expect(main).toHaveFocus()
  expect(within(main).getByRole('heading', { level: 1 })).toHaveTextContent(/good things for everyday living/i)
  expect(within(main).getByRole('img', { name: /illustrative design sample/i })).toBeVisible()
})

it('connects the header, navigation, hero and footer to real page destinations', () => {
  render(<App />)
  const header = screen.getByRole('banner')
  const nav = screen.getByRole('navigation', { name: 'Storefront' })
  const footer = screen.getByRole('contentinfo')
  const catalog = screen.getByRole('region', { name: 'Explore our selection' })
  expect(document.getElementById('home')).toBe(header)
  expect(document.getElementById('catalog')).toBe(catalog)
  for (const area of [nav, footer]) {
    expect(within(area).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '#home')
    expect(within(area).getByRole('link', { name: 'Catalog preview' })).toHaveAttribute('href', '#catalog')
  }
  expect(within(header).getByRole('link', { name: 'CommerceFlow home' })).toHaveAttribute('href', '#home')
  expect(within(header).getByRole('link', { name: 'Explore products' })).toHaveAttribute('href', '#catalog')
  expect(screen.getByRole('link', { name: 'View collection preview' })).toHaveAttribute('href', '#catalog')
  expect(within(nav).queryByRole('link', { name: /electronics/i })).not.toBeInTheDocument()
  expect(footer).toHaveTextContent(/cart and checkout are not available/i)
})
