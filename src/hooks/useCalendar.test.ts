import 'fake-indexeddb/auto'
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { db } from '../database/db'
import {
  archiveActivity,
  createActivity,
  updateActivityMetadata,
} from '../database/repositories/activities'
import { markCompleted } from '../database/repositories/history'
import { updateSchedule } from '../database/repositories/schedules'
import type { LocalDate } from '../utils/localDate'
import { useCalendar } from './useCalendar'

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  db.close()
})

it('reuses the loaded period and reflects external changes without resetting the inspected date', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 9, 12))
  const today = '2026-01-09'
  const first = '2025-12-29'
  const last = '2026-02-01'
  const monday = '2026-01-05'
  const { id } = await createActivity({
    type: 'scheduled',
    name: 'Read',
    startDate: monday,
    weekdays: [1, 5],
  })
  const queries = vi.spyOn(db.completions, 'where')
  const hook = renderHook((date: LocalDate) => useCalendar(first, last, date, today), {
    initialProps: today as LocalDate,
  })
  await waitFor(() => expect(hook.result.current?.day.pending[0]?.id).toBe(id))
  const initialReads = queries.mock.calls.length
  hook.rerender(monday)
  expect(hook.result.current?.indicators.get(monday)?.status).toBe('missed')
  expect(queries.mock.calls.length).toBe(initialReads)
  await act(async () => {
    await markCompleted(id, monday)
    await updateActivityMetadata(id, { name: 'Study' })
    await updateSchedule(id, { type: 'scheduled', weekdays: [2] })
  })
  await waitFor(() => {
    expect(hook.result.current?.day.completed[0]?.name).toBe('Study')
    expect(hook.result.current?.indicators.get(monday)?.status).toBe('complete')
    expect(hook.result.current?.indicators.get(today)?.progress.mandatory).toBe(0)
    expect(hook.result.current?.indicators.get('2026-01-13')?.progress.mandatory).toBe(1)
  })
  await act(async () => {
    await archiveActivity(id)
  })
  await waitFor(() => {
    expect(hook.result.current?.indicators.get('2026-01-13')?.progress.mandatory).toBe(0)
    expect(hook.result.current?.day.completed[0]?.id).toBe(id)
  })
  hook.unmount()
})
