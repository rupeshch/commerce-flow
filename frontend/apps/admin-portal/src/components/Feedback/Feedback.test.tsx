import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { Feedback } from './Feedback'

it('announces loading politely and errors urgently', () => {
  const { rerender } = render(<Feedback state="loading" message="Loading products" />)
  expect(screen.getByRole('status')).toHaveTextContent('Loading products')
  rerender(<Feedback state="error" message="Products unavailable. Try again later." />)
  expect(screen.getByRole('alert')).toHaveTextContent('Products unavailable. Try again later.')
  expect(screen.queryByRole('status')).toBeNull()
})
