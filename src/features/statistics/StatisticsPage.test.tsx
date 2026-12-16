import 'fake-indexeddb/auto'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { db } from '../../database/db'
import { createActivity } from '../../database/repositories/activities'
import { registerRelapse } from '../../database/repositories/history'
import * as queries from '../../database/repositories/queries'
import { StatisticsPage } from './StatisticsPage'
import CompletionTrend from './CompletionTrend'
import { periodStatistics, statisticsHistory } from '../../domain/statistics/statistics'
import { history } from '../../test/history'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 1, 6, 12))
})

afterEach(async () => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  await Promise.all(db.tables.map((table) => table.clear()))
})

it('keeps the selected chart result in bounds when 24 months become yearly bars', () => {
  // happy-dom has no layout engine. Give the responsive chart a content box.
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(360)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(180)
  const task = history({ type: 'daily', name: 'Spacer', startDate: '2024-01-01' })
  const start = statisticsHistory([task], '2025-12-31')
  const later = statisticsHistory([task], '2026-01-01')
  const { rerender } = render(
    <CompletionTrend trend={periodStatistics(start, 'all', start.today).trend} />,
  )
  const plot = screen.getByRole('group', { name: 'Wyniki na wykresie' })
  expect(plot.querySelectorAll('button')).toHaveLength(24)
  fireEvent.click(plot.querySelectorAll('button')[20]!)
  rerender(<CompletionTrend trend={periodStatistics(later, 'all', later.today).trend} />)
  expect(plot.querySelectorAll('button')).toHaveLength(3)
  expect(plot.querySelector('[aria-pressed=true]')).toHaveAccessibleName(/2026/)
})

it('offers a retry when a read fails and recovers without adding records', async () => {
  vi.spyOn(queries, 'readStatisticsHistory').mockRejectedValueOnce(new Error('Read failed'))
  render(
    <MemoryRouter>
      <StatisticsPage />
    </MemoryRouter>,
    { onCaughtError: () => {} },
  )
  expect(screen.getByRole('status')).toHaveTextContent('Wczytywanie statystyk')
  expect(await screen.findByRole('alert')).toHaveTextContent('Nie udało się')
  fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))
  expect(await screen.findByText('Nie masz jeszcze aktywności.')).toBeVisible()
  expect(await db.activities.count()).toBe(0)
})

it('retains the chosen month during an external correction and shows the updated lifetime record', async () => {
  const activity = await createActivity({
    name: 'No sweets',
    type: 'abstinence',
    startDate: '2026-01-01',
  })
  render(
    <MemoryRouter>
      <StatisticsPage />
    </MemoryRouter>,
  )
  fireEvent.click(await screen.findByRole('button', { name: 'Poprzedni okres' }))
  const resets = screen.getByText(/Resety w wybranym okresie/)
  expect(resets).toHaveTextContent(/0$/)
  await act(async () => {
    await registerRelapse(activity.id, '2026-01-31')
  })
  await waitFor(() => expect(resets).toHaveTextContent(/1$/))
  expect(screen.getByRole('heading', { name: /stycznia 2026/ })).toBeVisible()
  expect(screen.getAllByText('30 dni')).toHaveLength(2)
  expect(screen.getAllByText('6 dni')).toHaveLength(2)
})
