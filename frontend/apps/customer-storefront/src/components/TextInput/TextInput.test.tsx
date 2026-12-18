import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { TextInput } from './TextInput'

it('associates each label with its own editable field', async () => {
  const user = userEvent.setup()
  render(
    <>
      <TextInput label="First name" />
      <TextInput label="Last name" />
    </>,
  )

  await user.click(screen.getByText('Last name'))
  const last = screen.getByRole('textbox', { name: 'Last name' })
  expect(last).toHaveFocus()
  await user.keyboard('Patel')
  expect(last).toHaveValue('Patel')
  expect(screen.getByRole('textbox', { name: 'First name' })).toHaveValue('')
  await user.clear(last)
  expect(last).toHaveValue('')
})

it('keeps a visually hidden label accessible and blocks edits when disabled', async () => {
  const user = userEvent.setup()
  render(<TextInput id="query" type="search" label="Find items" hideLabel disabled />)

  const field = screen.getByRole('searchbox', { name: 'Find items' })
  expect(field).toBeDisabled()
  await user.type(field, 'shoes')
  expect(field).toHaveValue('')
})
