// @vitest-environment node
import 'fake-indexeddb/auto'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { calendarDay } from '../domain/activities/calendar'
import { db } from './db'
import {
  archiveActivity,
  createActivity,
  restoreActivity,
  updateActivityMetadata,
} from './repositories/activities'
import {
  markCompleted,
  registerRelapse,
  removeCompletion,
  removeRelapse,
} from './repositories/history'
import { readCalendarRange, readDay } from './repositories/queries'
import {
  removeOccurrenceException,
  setOccurrenceException,
  updateSchedule,
} from './repositories/schedules'

const first = '2026-01-05'
const last = '2026-01-11'
const today = '2026-01-16'
const selected = '2026-01-07'
function onJanuary(day: number) {
  vi.setSystemTime(new Date(2026, 0, day, 12))
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  onJanuary(16)
  await db.open()
})

afterEach(async () => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  await Promise.all(db.tables.map((table) => table.clear()))
})
afterAll(() => db.close())

describe('calendar range reads', () => {
  it('uses a bounded set of queries for six weeks, including historical schedules and renames', async () => {
    onJanuary(5)
    const { id } = await createActivity({ type: 'scheduled', name: 'Read', weekdays: [1, 3] })
    await markCompleted(id, first)
    onJanuary(8)
    await updateSchedule(id, { type: 'scheduled', weekdays: [5] })
    await updateActivityMetadata(id, { name: 'Study' })
    onJanuary(16)
    await markCompleted(id, today)
    const completions = vi.spyOn(db.completions, 'where')
    const exceptions = vi.spyOn(db.occurrenceExceptions, 'where')
    const { histories, indicators } = await readCalendarRange('2025-12-29', '2026-02-08', today)
    expect(indicators.size).toBe(42)
    expect(completions).toHaveBeenCalledTimes(1)
    expect(exceptions).toHaveBeenCalledTimes(1)
    expect(indicators.get('2026-01-02')?.status).toBe('neutral')
    expect(indicators.get(first)?.status).toBe('complete')
    expect(indicators.get(selected)?.status).toBe('missed')
    expect(indicators.get('2026-01-12')?.progress.mandatory).toBe(0)
    expect(indicators.get(today)?.status).toBe('complete')
    expect(calendarDay(histories, first, today).completed[0]).toMatchObject({
      name: 'Study',
      weekdays: [1, 3],
    })
    expect(calendarDay(histories, today, today).completed[0]).toMatchObject({ weekdays: [5] })
  })

  it('retains the effective schedule before the grid and applies only changes within the period', async () => {
    onJanuary(1)
    const { id } = await createActivity({ type: 'scheduled', name: 'Read', weekdays: [1] })
    await updateSchedule(id, { type: 'scheduled', weekdays: [2] }, '2026-01-03')
    await updateSchedule(id, { type: 'scheduled', weekdays: [4] }, '2026-01-02')
    await updateSchedule(id, { type: 'scheduled', weekdays: [5] }, '2026-01-08')
    await updateSchedule(id, { type: 'scheduled', weekdays: [7] }, '2026-01-13')
    const { histories, indicators } = await readCalendarRange(first, last, today)
    expect(histories[0]?.versions).toHaveLength(2)
    expect([...indicators.values()].map((item) => item.progress.mandatory)).toEqual([
      0, 1, 0, 0, 1, 0, 0,
    ])
  })

  it('respects multiple archive periods when correcting history, including a skipped completion', async () => {
    const { id } = await createActivity({ type: 'daily', name: 'Walk', startDate: first })
    await markCompleted(id, first)
    for (const day of [6, 9]) {
      onJanuary(day)
      await archiveActivity(id)
      onJanuary(day + 2)
      await restoreActivity(id)
    }
    onJanuary(16)
    await archiveActivity(id)
    const range = () => readCalendarRange(first, last, today)
    expect([...(await range()).indicators.values()].map((item) => item.progress.mandatory)).toEqual(
      [1, 0, 0, 1, 0, 0, 1],
    )
    await expect(markCompleted(id, selected)).rejects.toThrow('archived')
    await setOccurrenceException(id, first, { kind: 'skip' })
    expect((await range()).indicators.get(first)?.status).toBe('neutral')
    await removeOccurrenceException(id, first)
    expect((await range()).indicators.get(first)?.status).toBe('complete')
    await removeCompletion(id, first)
    expect((await range()).indicators.get(first)?.status).toBe('missed')
    await markCompleted(id, last)
    expect((await range()).indicators.get(last)?.progress).toEqual((await readDay(last)).progress)
  })

  it('reads only the latest valid earlier reset plus visible events and corrects one date', async () => {
    const { id } = await createActivity({
      type: 'abstinence',
      name: 'No sweets',
      startDate: '2025-10-10',
    })
    for (const date of ['2025-11-30', '2026-01-01', selected, today] as const)
      await registerRelapse(id, date)
    const { histories } = await readCalendarRange(first, last, today)
    expect(histories[0]?.relapses.map((row) => row.date).sort()).toEqual(['2026-01-01', selected])
    expect(calendarDay(histories, first, today).habits[0]?.current).toBe(4)
    expect(calendarDay(histories, selected, today).habits[0]?.relapsedOnDate).toBe(true)
    await removeRelapse(id, selected)
    const updated = await readCalendarRange(first, last, today)
    expect(calendarDay(updated.histories, selected, today).habits[0]?.current).toBe(6)
    expect(await db.relapses.count()).toBe(3)
    expect((await readDay(today)).abstinence[0]?.relapsedOnDate).toBe(true)
  })

  it('reads weekly completions only for the visible range and applies Monday targets', async () => {
    onJanuary(5)
    const { id } = await createActivity({ type: 'weeklyGoal', name: 'Run', target: 1 })
    await updateSchedule(id, { type: 'weeklyGoal', target: 3 })
    onJanuary(16)
    for (const date of [first, selected, today] as const) await markCompleted(id, date)
    const previous = await readCalendarRange(first, last, today)
    expect(previous.histories[0]?.completions).toHaveLength(2)
    expect(calendarDay(previous.histories, last, today).weeklyGoals[0]?.progress).toMatchObject({
      count: 2,
      target: 1,
      achieved: true,
    })
    await removeCompletion(id, first)
    const now = await readCalendarRange('2026-01-12', '2026-01-18', today)
    expect(calendarDay(now.histories, '2026-01-12', today).weeklyGoals[0]?.progress).toMatchObject({
      count: 1,
      target: 3,
      achieved: false,
    })
    const future = await readCalendarRange('2026-01-19', '2026-01-25', today)
    expect(future.histories[0]?.completions).toHaveLength(0)
    await expect(markCompleted(id, '2026-01-19')).rejects.toThrow('Future')
  })
})
