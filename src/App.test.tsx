import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { App } from './App'

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('Daily routes', () => {
  it.each([
    ['/', 'Dzisiaj', 'Mój dzień.'],
    ['/calendar', 'Kalendarz', 'Kalendarz'],
    ['/statistics', 'Statystyki', 'Statystyki'],
    ['/settings', 'Ustawienia', 'Ustawienia'],
  ])('renders %s with the correct heading and current link', (path, label, title) => {
    renderAt(path)

    expect(screen.getByRole('heading', { level: 1, name: title })).toBeVisible()
    expect(screen.getByRole('link', { current: 'page' })).toHaveAccessibleName(label)
  })

  it('redirects unknown paths to Today', async () => {
    renderAt('/unknown')

    expect(await screen.findByRole('heading', { name: 'Mój dzień.' })).toBeVisible()
    expect(screen.getByRole('link', { current: 'page' })).toHaveAttribute('href', '/')
  })
})

describe('Today preview', () => {
  it('updates the daily percentage, moves tasks and allows undo', () => {
    renderAt('/')
    const getTask = () => screen.getByRole('checkbox', { name: 'Nauka angielskiego' })
    expect(screen.getByText('40%')).toBeVisible()
    fireEvent.click(getTask())
    expect(getTask()).toBeChecked()
    expect(screen.getByText('60%')).toBeVisible()
    expect(screen.getByText('3 z 5 zadań wykonanych')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Zwiń wykonane zadania' }))
    expect(screen.queryByRole('checkbox', { name: 'Nauka angielskiego' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Rozwiń wykonane zadania' }))
    fireEvent.click(getTask())
    expect(getTask()).not.toBeChecked()
    expect(screen.getByText('40%')).toBeVisible()
  })

  it('shows the empty state when all mandatory activities are done', () => {
    renderAt('/')
    for (const task of screen.getAllByRole('checkbox', { checked: false })) {
      fireEvent.click(task)
    }
    expect(screen.getByText('100%')).toBeVisible()
    expect(screen.getByText('Wszystko wykonane!')).toBeVisible()
  })

  it('keeps weekly goals outside daily progress', () => {
    renderAt('/')
    const goal = screen.getByRole('button', { name: /Siłownia/ })
    const progress = screen.getByRole('progressbar', { name: 'Siłownia' })
    fireEvent.click(goal)
    expect(progress).toHaveAttribute('aria-valuenow', '3')
    expect(screen.getByText('40%')).toBeVisible()
    fireEvent.click(goal)
    expect(progress).toHaveAttribute('aria-valuenow', '2')
  })

  it('keeps temporary task changes local to a selected day', () => {
    renderAt('/')
    const week = within(screen.getByRole('group', { name: 'Bieżący tydzień' }))
    const today = week.getByRole('button', { current: 'date' })
    const [another] = week.getAllByRole('button', { pressed: false })
    fireEvent.click(screen.getByRole('checkbox', { name: 'Praca nad projektem' }))
    fireEvent.click(another!)
    expect(week.getByRole('button', { pressed: true })).toBe(another)
    expect(screen.getByText('40%')).toBeVisible()
    fireEvent.click(today)
    expect(screen.getByText('60%')).toBeVisible()
  })
})
