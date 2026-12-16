import 'fake-indexeddb/auto'
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { db } from '../database/db'
import {
  archiveActivity,
  createActivity,
  restoreActivity,
  updateActivityMetadata,
} from '../database/repositories/activities'
import {
  markCompleted,
  removeCompletion,
  registerRelapse,
  removeRelapse,
} from '../database/repositories/history'
import {
  removeOccurrenceException,
  setOccurrenceException,
  updateSchedule,
} from '../database/repositories/schedules'
import type { Period } from '../domain/statistics/periods'
import { useStatistics } from './useStatistics'

const monday = '2026-01-05'
const today = '2026-01-09'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 9, 12))
})
afterEach(async () => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  await Promise.all(db.tables.map((table) => table.clear()))
})

it('batches reads and reuses the full history for a new period and anchor', async () => {
  for (const name of ['A', 'B', 'C']) {
    await createActivity({ name, type: 'abstinence', startDate: '2025-01-05' })
    await createActivity({ name, type: 'daily', startDate: '2025-01-05' })
  }
  const reads = vi.spyOn(db.completions, 'where')
  const resets = vi.spyOn(db.relapses, 'where')
  const hook = renderHook((period: Period) => useStatistics(today, period, '2025-12-10'), {
    initialProps: 'all' as Period,
  })
  await waitFor(() => expect(hook.result.current?.history.days.size).toBe(370))
  const initial = hook.result.current?.history
  expect(reads).toHaveBeenCalledTimes(1)
  expect(resets).toHaveBeenCalledTimes(1)
  hook.rerender('month')
  expect(hook.result.current?.history).toBe(initial)
  expect(hook.result.current?.stats.overall.mandatory).toBe(93)
  expect(reads).toHaveBeenCalledTimes(1)
  expect(resets).toHaveBeenCalledTimes(1)
  hook.unmount()
})

it('reflects edits to a previous month without changing the displayed period', async () => {
  const past = '2025-12-31'
  const { id } = await createActivity({
    name: 'Read',
    type: 'daily',
    startDate: past,
    trackStreak: true,
  })
  const hook = renderHook(() => useStatistics(today, 'month', past))
  function view() {
    return hook.result.current?.stats
  }
  await waitFor(() => expect(view()?.overall).toMatchObject({ rate: 0, missed: 1 }))
  await act(async () => {
    await markCompleted(id, past)
  })
  await waitFor(() => expect(view()?.overall.rate).toBe(100))
  await act(async () => {
    await setOccurrenceException(id, past, { kind: 'skip' })
  })
  await waitFor(() => expect(view()?.overall.rate).toBeNull())
  expect(await db.completions.count()).toBe(1)
  await act(async () => {
    await removeOccurrenceException(id, past)
    await updateActivityMetadata(id, { name: 'Book' })
    await archiveActivity(id)
  })
  await waitFor(() =>
    expect(view()?.tasks[0]).toMatchObject({
      activity: { name: 'Book', archivedOn: today },
      rate: 100,
      record: { current: null, longest: 1 },
    }),
  )
  expect(view()?.range).toEqual({ first: '2025-12-01', last: past })
  await act(async () => {
    await removeCompletion(id, past)
  })
  await waitFor(() => expect(view()?.tasks[0]).toMatchObject({ rate: 0, record: { longest: 0 } }))
  hook.unmount()
})

it('reacts to toggles, schedule updates, archive, restoration, and corrected relapse history', async () => {
  const task = await createActivity({
    name: 'Read',
    type: 'scheduled',
    weekdays: [1, 5],
    startDate: monday,
    trackStreak: true,
  })
  const habit = await createActivity({ name: 'No sweets', type: 'abstinence', startDate: monday })
  const hook = renderHook(() => useStatistics(today, 'week', today))
  function view() {
    return hook.result.current?.stats
  }
  await waitFor(() => expect(view()?.overall).toMatchObject({ missed: 1, pending: 1 }))
  await act(async () => {
    await markCompleted(task.id, today)
  })
  await waitFor(() => expect(view()?.overall.rate).toBe(50))
  await act(async () => {
    await removeCompletion(task.id, today)
  })
  await waitFor(() => expect(view()?.overall.rate).toBe(0))
  await act(async () => {
    await updateSchedule(task.id, { type: 'scheduled', weekdays: [2] })
  })
  await waitFor(() =>
    expect(view()?.overall).toMatchObject({ mandatory: 1, missed: 1, pending: 0 }),
  )
  await act(async () => {
    await setOccurrenceException(task.id, today, { kind: 'override' })
  })
  await waitFor(() => expect(view()?.overall.pending).toBe(1))
  await act(async () => {
    await archiveActivity(task.id)
    await registerRelapse(habit.id, '2026-01-08')
  })
  await waitFor(() => {
    expect(view()?.overall.pending).toBe(0)
    expect(view()?.habits[0]).toMatchObject({
      relapses: 1,
      latest: '2026-01-08',
      record: { current: 1, longest: 3 },
    })
  })
  await act(async () => {
    await restoreActivity(task.id)
    await removeRelapse(habit.id, '2026-01-08')
  })
  await waitFor(() => {
    expect(view()?.overall.pending).toBe(1)
    expect(view()?.habits[0]).toMatchObject({
      relapses: 0,
      latest: undefined,
      record: { current: 4, longest: 4 },
    })
  })
  hook.unmount()
})
