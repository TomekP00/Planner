import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { Select, Switch, TextArea, TextInput } from './Fields'

it('associates fields with visible labels and forwards native properties', () => {
  render(
    <>
      <TextInput label="Nazwa" required />
      <TextArea label="Opis" disabled />
      <Select label="Priorytet" defaultValue="low">
        <option value="high">Wysoki</option>
        <option value="low">Niski</option>
      </Select>
      <Switch label="Tryb ciemny" />
    </>,
  )
  expect(screen.getByRole('textbox', { name: 'Nazwa' })).toBeRequired()
  expect(screen.getByRole('textbox', { name: 'Opis' })).toBeDisabled()
  expect(screen.getByRole('combobox', { name: 'Priorytet' })).toHaveValue('low')
  const toggle = screen.getByRole('switch', { name: 'Tryb ciemny' })
  fireEvent.click(toggle)
  expect(toggle).toBeChecked()
})
