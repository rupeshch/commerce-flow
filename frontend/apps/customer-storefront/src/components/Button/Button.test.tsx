import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { Button } from './Button'

it('supports keyboard activation without accidentally submitting a form', async () => {
  const user = userEvent.setup()
  const activate = vi.fn()
  const submit = vi.fn((event: React.FormEvent) => event.preventDefault())
  render(
    <form onSubmit={submit}>
      <Button onClick={activate}>Preview</Button>
      <Button type="submit">Save</Button>
    </form>,
  )

  await user.tab()
  expect(screen.getByRole('button', { name: 'Preview' })).toHaveFocus()
  await user.keyboard('{Enter}')
  expect(activate).toHaveBeenCalledOnce()
  expect(submit).not.toHaveBeenCalled()

  await user.click(screen.getByRole('button', { name: 'Save' }))
  expect(submit).toHaveBeenCalledOnce()
})

it('ignores clicks and skips disabled buttons when tabbing', async () => {
  const user = userEvent.setup()
  const activate = vi.fn()
  render(
    <>
      <Button disabled onClick={activate}>
        Buy
      </Button>
      <Button>Back</Button>
    </>,
  )

  const buy = screen.getByRole('button', { name: 'Buy' })
  expect(buy).toBeDisabled()
  await user.click(buy)
  expect(activate).not.toHaveBeenCalled()
  await user.tab()
  expect(screen.getByRole('button', { name: 'Back' })).toHaveFocus()
})
