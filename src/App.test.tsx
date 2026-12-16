import 'fake-indexeddb/auto'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MotionConfig } from 'motion/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { db } from './database/db'
import { createActivity } from './database/repositories/activities'
import { completionHistory } from './database/repositories/history'
import { App } from './App'

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <MotionConfig skipAnimations>
        <App />
      </MotionConfig>
    </MemoryRouter>,
  )
}

describe('Daily routes', () => {
  it.each([
    ['/', 'Dzisiaj', 'Mój dzień.'],
    ['/calendar', 'Kalendarz', 'Kalendarz.'],
    ['/statistics', 'Statystyki', 'Statystyki.'],
    ['/settings', 'Ustawienia', 'Ustawienia.'],
  ])('renders %s with the correct heading and current link', async (path, label, title) => {
    renderAt(path)

    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeVisible()
    expect(screen.getByRole('link', { current: 'page' })).toHaveAccessibleName(label)
  })

  it('redirects unknown paths to Today', async () => {
    renderAt('/unknown')

    expect(await screen.findByRole('heading', { name: 'Mój dzień.' })).toBeVisible()
    expect(screen.getByRole('link', { current: 'page' })).toHaveAttribute('href', '/')
  })
})

describe('Today with IndexedDB', () => {
  afterEach(async () => {
    vi.restoreAllMocks()
    vi.useRealTimers()
    await Promise.all(db.tables.map((table) => table.clear()))
  })

  it('starts empty and offers the four types without seeding the database', async () => {
    renderAt('/')
    expect(await screen.findByText('Zaplanuj swój pierwszy dzień.')).toBeVisible()
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(screen.getByRole('button', { name: 'Dodaj nową aktywność' })).toBeVisible()
    expect(await db.activities.count()).toBe(0)
    expect(await db.categories.count()).toBe(0)
  })

  it('moves a task, updates progress and streak, collapses and undoes the completion', async () => {
    const task = await createActivity({ type: 'daily', name: 'Czytanie', trackStreak: true })
    renderAt('/')
    const checkbox = () => screen.getByRole('checkbox', { name: task.name })
    expect(await screen.findByText('0%')).toBeVisible()
    fireEvent.click(checkbox())
    expect(await screen.findByText('Wszystkie zadania wykonane.')).toBeVisible()
    expect(screen.getByText('100%')).toBeVisible()
    expect(await screen.findByRole('img', { name: 'Seria: 1 dzień' })).toBeVisible()
    expect(checkbox()).toBeChecked()
    expect(await completionHistory(task.id)).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Zwiń wykonane zadania' }))
    expect(screen.queryByRole('checkbox')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Rozwiń wykonane zadania' }))
    fireEvent.click(checkbox())
    expect(await screen.findByText('0%')).toBeVisible()
    expect(checkbox()).not.toBeChecked()
    expect(await completionHistory(task.id)).toHaveLength(0)
  })

  it('keeps the activity draft on failure and submits only once on retry', async () => {
    renderAt('/')
    await screen.findByText('Zaplanuj swój pierwszy dzień.')
    fireEvent.click(screen.getByRole('button', { name: 'Dodaj nową aktywność' }))
    fireEvent.click(screen.getByRole('button', { name: /Codzienna aktywność/ }))
    const input = screen.getByRole('textbox', { name: 'Nazwa' })
    fireEvent.change(input, { target: { value: 'Gimnastyka' } })
    const submit = screen.getByRole('button', { name: 'Dodaj aktywność' })
    await waitFor(() => expect(submit).toBeEnabled())
    vi.spyOn(db.activities, 'add').mockRejectedValueOnce(new Error('storage full'))
    fireEvent.click(submit)
    expect(await screen.findByRole('alert')).toHaveTextContent('Nie udało się zapisać')
    expect(input).toHaveValue('Gimnastyka')
    expect(await db.activities.count()).toBe(0)
    fireEvent.submit(input.closest('form')!)
    fireEvent.submit(input.closest('form')!)
    expect(await screen.findByRole('checkbox', { name: 'Gimnastyka' })).toBeVisible()
    expect(await db.activities.count()).toBe(1)
  })

  it('keeps the previous progress when writing a completion fails', async () => {
    await createActivity({ type: 'daily', name: 'Spacer' })
    renderAt('/')
    const task = await screen.findByRole('checkbox')
    vi.spyOn(db.completions, 'add').mockRejectedValueOnce(new Error('storage full'))
    fireEvent.click(task)
    expect(await screen.findByRole('alert')).toHaveTextContent('Nie udało się')
    expect(task).not.toBeChecked()
    expect(screen.getByText('0%')).toBeVisible()
  })

  it('follows local midnight on focus and visibility changes, including a new week', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 0, 11, 23, 59))
    await createActivity({ type: 'scheduled', name: 'Poniedziałki', weekdays: [1] })
    renderAt('/')
    expect(await screen.findByText('Brak zaplanowanych zadań na ten dzień.')).toBeVisible()
    vi.setSystemTime(new Date(2026, 0, 12, 0, 1))
    fireEvent(window, new Event('focus'))
    expect(await screen.findByRole('checkbox')).toHaveAccessibleName('Poniedziałki')
    vi.setSystemTime(new Date(2026, 0, 13, 6))
    fireEvent(document, new Event('visibilitychange'))
    await waitFor(() => {
      const current = screen.getByRole('button', { current: 'date' })
      expect(current).toHaveAccessibleName('Wt 13')
      expect(current).toHaveAttribute('aria-description', 'wtorek, 13 stycznia')
    })
    expect(await screen.findByText('Brak zaplanowanych zadań na ten dzień.')).toBeVisible()
  })
})
