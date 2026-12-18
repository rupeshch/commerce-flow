import { render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { EmptyState, ErrorState, LoadingState } from './Feedback'

it('announces loading politely with a useful explanation', () => {
  render(<LoadingState />)
  const status = screen.getByRole('status')
  expect(status).toHaveAttribute('aria-live', 'polite')
  expect(within(status).getByRole('heading', { name: 'Loading the collection' })).toBeVisible()
  expect(status).toHaveTextContent(/please wait/i)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('explains an empty collection without reporting an error', () => {
  render(<EmptyState />)
  expect(screen.getByRole('heading', { name: 'The collection is on its way' })).toBeVisible()
  expect(screen.getByText(/live product browsing.*not available yet/i)).toBeVisible()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('announces a failure and explains the next step without offering a fake retry', () => {
  render(<ErrorState />)
  const alert = screen.getByRole('alert')
  expect(
    within(alert).getByRole('heading', { name: /couldn’t load the collection/i }),
  ).toBeVisible()
  expect(alert).toHaveTextContent(/try again later/i)
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})

it.each([LoadingState, EmptyState, ErrorState])('supports custom copy in %s', (State) => {
  render(<State title="Custom title" description="Specific guidance" />)
  expect(screen.getByRole('heading', { name: 'Custom title' })).toBeVisible()
  expect(screen.getByText('Specific guidance')).toBeVisible()
})
