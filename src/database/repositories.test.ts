// @vitest-environment node
import 'fake-indexeddb/auto'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { NewActivity } from '../domain/activities/models'
import { scheduleOn } from '../domain/activities/scheduling'
import { calculateStreak } from '../domain/streaks/streaks'
import { db } from './db'
import { editActivity, readEditableActivity } from './repositories/editor'
import {
  archiveActivity,
  createActivity,
  getActivity,
  listActiveActivities,
  listArchivedActivities,
  permanentlyDeleteActivity,
  restoreActivity,
  updateActivityMetadata,
  updateActivityOrder,
} from './repositories/activities'
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
  updateCategoryOrder,
} from './repositories/categories'
import {
  completionHistory,
  isCompleted,
  markCompleted,
  registerRelapse,
  relapseHistory,
  removeCompletion,
  removeRelapse,
  toggleCompletion,
} from './repositories/history'
import { getActivityHistory, readDay } from './repositories/queries'
import {
  removeOccurrenceException,
  setOccurrenceException,
  updateSchedule,
} from './repositories/schedules'

const monday = '2026-01-05'
const tuesday = '2026-01-06'
const wednesday = '2026-01-07'
const sunday = '2026-01-11'
const daily = { name: 'Read', type: 'daily', startDate: monday, trackStreak: true } as const
const habit = { name: 'No sweets', type: 'abstinence', startDate: monday } as const

function onJanuary(day: number) {
  vi.setSystemTime(new Date(2026, 0, day, 12))
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  onJanuary(11)
  await db.open()
})

afterEach(async () => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  // Only this test process's in-memory IndexedDB is in scope.
  await Promise.all(db.tables.map((table) => table.clear()))
})

afterAll(() => db.close())

describe('database and activity management', () => {
  it('keeps later events intact but excludes them after moving back a local day', async () => {
    const goal = await createActivity({
      type: 'weeklyGoal',
      target: 2,
      name: 'Walk',
      startDate: monday,
    })
    const task = await createActivity(daily)
    const reset = await createActivity(habit)
    await markCompleted(goal.id, tuesday)
    await markCompleted(goal.id, wednesday)
    await markCompleted(task.id, wednesday)
    await registerRelapse(reset.id, wednesday)
    const past = await readDay(monday, tuesday)
    expect(past.weeklyGoals[0]?.progress.count).toBe(1)
    const future = await readDay(wednesday, tuesday)
    expect(future.completed).toHaveLength(0)
    expect(future.abstinence[0]?.relapsedOnDate).toBe(false)
    expect(future.abstinence[0]?.streak.current).toBe(1)
    const back = await readDay(wednesday, wednesday)
    expect(back.weeklyGoals[0]?.progress.count).toBe(2)
    expect(back.completed).toHaveLength(1)
    expect(back.abstinence[0]?.relapsedOnDate).toBe(true)
  })

  it('initializes version one with no seed data', async () => {
    expect(db.name).toBe('DailyTestDB')
    expect(db.verno).toBe(1)
    expect(db.tables).toHaveLength(7)
    for (const table of db.tables) expect(await table.count()).toBe(0)
  })

  it('defaults the date locally, trims names and preserves metadata on partial edits', async () => {
    const category = await createCategory({ name: ' Learning ', color: 'sage', icon: 'book' })
    const created = await createActivity({
      type: 'daily',
      name: ' Read ',
      categoryId: category.id,
      priority: 'high',
      description: 'Book',
      icon: 'book',
    })
    expect(created).toMatchObject({
      name: 'Read',
      startDate: sunday,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    })
    expect(created.id).toMatch(/^[a-f0-9-]{36}$/)
    onJanuary(12)
    await updateActivityMetadata(created.id, { name: 'Study', trackStreak: true })
    expect(await getActivity(created.id)).toMatchObject({
      ...created,
      updatedAt: Date.now(),
      name: 'Study',
      trackStreak: true,
    })
    await updateActivityMetadata(created.id, { description: undefined, categoryId: undefined })
    expect((await getActivity(created.id))?.categoryId).toBeUndefined()
    expect((await getActivity(created.id))?.description).toBeUndefined()
  })

  it.each([
    { name: ' ', type: 'daily' },
    { name: 'Read', type: 'unknown' },
    { name: 'Read', type: 'daily', startDate: '2025-02-29' },
    { name: 'Read', type: 'scheduled', weekdays: [] },
    { name: 'Read', type: 'scheduled', weekdays: [0, 1] },
    { name: 'Read', type: 'scheduled', weekdays: [8] },
    { name: 'Read', type: 'weeklyGoal', target: 0 },
    { name: 'Read', type: 'weeklyGoal', target: 8 },
    { name: 'Read', type: 'weeklyGoal', target: 1.5 },
    { name: 'Read', type: 'daily', categoryId: 'missing' },
    { name: 'Read', type: 'abstinence', trackStreak: true },
    { name: 'Read', type: 'abstinence', startDate: '2026-01-12' },
  ])('rejects invalid input %j without a partial insert', async (input) => {
    await expect(createActivity(input as NewActivity)).rejects.toThrow()
    expect(await db.activities.count()).toBe(0)
  })

  it('prevents invalid edits and unknown references', async () => {
    const { id } = await createActivity(daily)
    await expect(updateActivityMetadata(id, { name: '  ' })).rejects.toThrow()
    await expect(updateActivityMetadata(id, { categoryId: 'missing' })).rejects.toThrow()
    await expect(markCompleted('missing', monday)).rejects.toThrow('not found')
    await expect(registerRelapse('missing', monday)).rejects.toThrow('not found')
    await expect(updateSchedule('missing', { type: 'daily' })).rejects.toThrow()
    await expect(setOccurrenceException('missing', monday, { kind: 'skip' })).rejects.toThrow()
    expect((await getActivity(id))?.name).toBe('Read')
  })

  it('manages categories and detaches their activities without removing history', async () => {
    const a = await createCategory({ name: 'A' })
    const b = await createCategory({ name: 'B' })
    await updateCategory(a.id, { name: 'New A', icon: 'book' })
    await updateCategoryOrder([b.id, a.id])
    expect((await listCategories()).map((c) => c.name)).toEqual(['B', 'New A'])
    const { id } = await createActivity({ ...daily, categoryId: a.id })
    await markCompleted(id, monday)
    await deleteCategory(a.id)
    expect((await getActivity(id))?.categoryId).toBeUndefined()
    expect(await isCompleted(id, monday)).toBe(true)
    expect(await listCategories()).toHaveLength(1)
  })

  it('keeps stable order for subsets and validates an entire reorder before writing', async () => {
    const [a, b, c] = await Promise.all([
      createActivity(daily),
      createActivity(habit),
      createActivity(daily),
    ])
    await updateActivityOrder([c.id, a.id])
    await expect(updateActivityOrder([b.id, b.id])).rejects.toThrow()
    await expect(updateActivityOrder([b.id, 'unknown'])).rejects.toThrow()
    db.close()
    await db.open()
    expect((await listActiveActivities()).map((row) => row.id)).toEqual([c.id, b.id, a.id])
  })

  it('archives and restores without losing events or making a pause into missed days', async () => {
    const task = await createActivity(daily)
    const resolution = await createActivity(habit)
    await markCompleted(task.id, '2026-01-10')
    await registerRelapse(resolution.id, wednesday)
    for (const row of [task, resolution]) await archiveActivity(row.id)
    expect(await listActiveActivities()).toEqual([])
    expect(await listArchivedActivities()).toHaveLength(2)
    expect(await completionHistory(task.id)).toHaveLength(1)
    expect(await relapseHistory(resolution.id)).toHaveLength(1)
    await expect(markCompleted(task.id, sunday)).rejects.toThrow('archived')
    await expect(registerRelapse(resolution.id, sunday)).rejects.toThrow('archived')
    await markCompleted(task.id, '2026-01-09')
    onJanuary(15)
    for (const row of [task, resolution]) await restoreActivity(row.id)
    expect(await listActiveActivities()).toHaveLength(2)
    expect(await listArchivedActivities()).toEqual([])
    expect((await readDay('2026-01-14')).progress.mandatory).toBe(0)
    await expect(markCompleted(task.id, '2026-01-12')).rejects.toThrow('archived')
    expect(calculateStreak(await getActivityHistory(task.id), '2026-01-15')).toEqual({
      current: 2,
      longest: 2,
    })
    expect((await readDay('2026-01-15')).abstinence[0]?.streak.current).toBe(4)
  })
})

describe('planner editing', () => {
  it('updates the plan from today without rewriting a completed weekday', async () => {
    const { id } = await createActivity({ ...daily, type: 'scheduled', weekdays: [1, 7] })
    await markCompleted(id, monday)
    await editActivity(id, { type: 'scheduled', name: 'Run', weekdays: [2] })
    expect((await readDay(monday)).completed[0]?.id).toBe(id)
    expect((await readDay(sunday)).progress.mandatory).toBe(0)
    expect(await readEditableActivity(id)).toMatchObject({ name: 'Run', weekdays: [2] })
    expect(await getActivity(id)).toMatchObject({ weekdays: [1, 7] })
    await expect(editActivity(id, { type: 'daily', name: 'Other' })).rejects.toThrow()
    expect(await db.scheduleVersions.count()).toBe(1)
  })
  it('reads and edits a queued target and rolls back a failed schedule write', async () => {
    const input = { type: 'weeklyGoal', name: 'Run', target: 2 } as const
    const { id } = await createActivity(input)
    await editActivity(id, { ...input, target: 4 })
    expect((await readDay(sunday)).weeklyGoals[0]?.progress.target).toBe(2)
    expect(await readEditableActivity(id)).toMatchObject({ target: 4 })
    vi.spyOn(db.scheduleVersions, 'put').mockRejectedValueOnce(new Error('storage full'))
    await expect(editActivity(id, { ...input, name: 'Other', target: 6 })).rejects.toThrow(
      'storage full',
    )
    expect(await readEditableActivity(id)).toMatchObject({ name: 'Run', target: 4 })
    expect(await db.scheduleVersions.count()).toBe(1)
    onJanuary(12)
    await editActivity(id, { ...input, name: 'Gym', target: 4 })
    expect(await db.scheduleVersions.count()).toBe(1)
    expect((await readDay('2026-01-12')).weeklyGoals[0]?.progress.target).toBe(4)
  })
  it('returns the exact relapse date and caps future streak previews at today', async () => {
    const { id } = await createActivity(habit)
    await registerRelapse(id, tuesday)
    expect((await readDay(tuesday)).abstinence[0]?.relapsedOnDate).toBe(true)
    expect((await readDay(wednesday)).abstinence[0]?.relapsedOnDate).toBe(false)
    expect((await readDay('2026-01-14', sunday)).abstinence[0]?.streak.current).toBe(5)
  })
})

describe('event transactions', () => {
  it('serializes competing writes and enforces the unique index at the database boundary', async () => {
    const { id } = await createActivity(daily)
    const [a, b] = await Promise.all([markCompleted(id, monday), markCompleted(id, monday)])
    expect(b).toEqual(a)
    expect(await isCompleted(id, monday)).toBe(true)
    await expect(db.completions.add({ ...a, id: crypto.randomUUID() })).rejects.toMatchObject({
      name: 'ConstraintError',
    })
    expect(await completionHistory(id)).toEqual([a])
  })

  it('removes idempotently and toggles atomically', async () => {
    const { id } = await createActivity(daily)
    expect(await toggleCompletion(id, monday)).toBe(true)
    expect(await toggleCompletion(id, monday)).toBe(false)
    await Promise.all([toggleCompletion(id, monday), toggleCompletion(id, monday)])
    expect(await isCompleted(id, monday)).toBe(false)
    await markCompleted(id, monday)
    await removeCompletion(id, monday)
    await removeCompletion(id, monday)
    expect(await completionHistory(id)).toEqual([])
  })

  it('recomputes pending tasks and streaks after a historical removal', async () => {
    const { id } = await createActivity(daily)
    for (const date of [wednesday, monday, tuesday] as const) await markCompleted(id, date)
    expect((await completionHistory(id)).map((row) => row.date)).toEqual([
      monday,
      tuesday,
      wednesday,
    ])
    expect(calculateStreak(await getActivityHistory(id), wednesday).current).toBe(3)
    await removeCompletion(id, tuesday)
    expect((await readDay(tuesday)).pending).toHaveLength(1)
    expect(calculateStreak(await getActivityHistory(id), wednesday)).toEqual({
      current: 1,
      longest: 1,
    })
  })

  it('rejects invalid dates, future events, dates before start and incorrect event types', async () => {
    const task = await createActivity(daily)
    const resolution = await createActivity(habit)
    for (const date of ['2026-01-04', '2026-01-12', '2026-02-30'] as const) {
      await expect(markCompleted(task.id, date)).rejects.toThrow()
      await expect(registerRelapse(resolution.id, date)).rejects.toThrow()
    }
    await expect(markCompleted(resolution.id, monday)).rejects.toThrow()
    await expect(registerRelapse(task.id, monday)).rejects.toThrow()
    expect(await db.completions.count()).toBe(0)
    expect(await db.relapses.count()).toBe(0)
  })

  it('deduplicates relapse attempts, preserves older records and supports corrections', async () => {
    const { id } = await createActivity(habit)
    const event = await registerRelapse(id, tuesday)
    const [a, b] = await Promise.all([registerRelapse(id, sunday), registerRelapse(id, sunday)])
    expect(a).toEqual(b)
    await expect(db.relapses.add({ ...a, id: crypto.randomUUID() })).rejects.toMatchObject({
      name: 'ConstraintError',
    })
    expect(await relapseHistory(id)).toEqual([event, a])
    expect((await readDay(sunday)).abstinence[0]?.streak.current).toBe(0)
    await removeRelapse(id, sunday)
    await removeRelapse(id, sunday)
    expect(await relapseHistory(id)).toEqual([event])
    expect((await readDay(sunday)).abstinence[0]?.streak.current).toBe(5)
  })

  it('enforces the schedule, single-day overrides and skips', async () => {
    const { id } = await createActivity({ ...daily, type: 'scheduled', weekdays: [1, 3] })
    await expect(markCompleted(id, tuesday)).rejects.toThrow('not scheduled')
    await setOccurrenceException(id, tuesday, { kind: 'override', name: 'Special' })
    await markCompleted(id, tuesday)
    expect((await readDay(tuesday)).completed[0]?.name).toBe('Special')
    await setOccurrenceException(id, tuesday, { kind: 'skip' })
    expect(await db.occurrenceExceptions.count()).toBe(1)
    expect((await readDay(tuesday)).progress.mandatory).toBe(0)
    await removeCompletion(id, tuesday)
    await setOccurrenceException(id, wednesday, { kind: 'skip' })
    await expect(markCompleted(id, wednesday)).rejects.toThrow('not scheduled')
    await removeOccurrenceException(id, wednesday)
    await markCompleted(id, wednesday)
    expect((await readDay(wednesday)).progress.percentage).toBe(100)
  })
})

describe('versioning and data safety', () => {
  it('applies a schedule change at the requested date and rejects historical rewrites', async () => {
    const { id } = await createActivity(daily)
    await markCompleted(id, tuesday)
    await expect(updateSchedule(id, { type: 'scheduled', weekdays: [] }, sunday)).rejects.toThrow()
    await expect(updateSchedule(id, { type: 'weeklyGoal', target: 4 })).rejects.toThrow()
    await expect(updateSchedule(id, { type: 'daily' }, monday)).rejects.toThrow()
    await updateSchedule(id, { type: 'scheduled', weekdays: [1] }, '2026-01-12')
    onJanuary(14)
    expect((await readDay(tuesday)).completed).toHaveLength(1)
    await markCompleted(id, '2026-01-12')
    await expect(markCompleted(id, '2026-01-13')).rejects.toThrow()
    expect(await completionHistory(id)).toHaveLength(2)
  })

  it('changes the weekly target next Monday and preserves extra completions across reopening', async () => {
    const { id } = await createActivity({
      name: 'Gym',
      type: 'weeklyGoal',
      startDate: monday,
      target: 2,
      trackStreak: true,
    })
    for (const date of [monday, wednesday, sunday, sunday] as const) await markCompleted(id, date)
    await expect(updateSchedule(id, { type: 'weeklyGoal', target: 4 }, sunday)).rejects.toThrow(
      'Mondays',
    )
    const first = await updateSchedule(id, { type: 'weeklyGoal', target: 3 })
    const edited = await updateSchedule(id, { type: 'weeklyGoal', target: 4 })
    expect(edited.id).toBe(first.id)
    expect(edited.effectiveFrom).toBe('2026-01-12')
    db.close()
    await db.open()
    const saved = await getActivityHistory(id)
    expect(saved.versions).toHaveLength(1)
    expect(saved.completions).toHaveLength(3)
    expect(scheduleOn(saved, sunday)).toMatchObject({ target: 2 })
    expect((await readDay(sunday)).weeklyGoals[0]?.progress).toMatchObject({
      count: 3,
      target: 2,
      achieved: true,
    })
    expect((await readDay(sunday)).weeklyGoals[0]?.completedOnDate).toBe(true)
    expect((await readDay(tuesday)).weeklyGoals[0]?.completedOnDate).toBe(false)
    expect((await readDay('2026-01-12')).weeklyGoals[0]?.progress).toMatchObject({
      count: 0,
      target: 4,
      achieved: false,
    })
    expect(calculateStreak(saved, '2026-01-12').current).toBe(1)
  })

  it('applies edits to a future goal in its first partial week without creating early occurrences', async () => {
    const { id } = await createActivity({
      type: 'weeklyGoal',
      name: 'Gym',
      target: 4,
      startDate: '2026-01-21',
    })
    const version = await updateSchedule(id, { type: 'weeklyGoal', target: 3 })
    expect(version.effectiveFrom).toBe('2026-01-19')
    expect((await readDay('2026-01-20')).weeklyGoals).toHaveLength(0)
    expect((await readDay('2026-01-21')).weeklyGoals[0]?.progress.target).toBe(3)
  })

  it('removes only the requested activities and all their dependent rows', async () => {
    const task = await createActivity(daily)
    const keep = await createActivity(daily)
    const resolution = await createActivity(habit)
    await markCompleted(task.id, monday)
    await markCompleted(keep.id, tuesday)
    await registerRelapse(resolution.id, monday)
    await updateSchedule(task.id, { type: 'scheduled', weekdays: [4] })
    await setOccurrenceException(task.id, tuesday, { kind: 'skip' })
    await permanentlyDeleteActivity(task.id)
    expect(await getActivity(task.id)).toBeUndefined()
    expect(await db.scheduleVersions.count()).toBe(0)
    expect(await db.occurrenceExceptions.count()).toBe(0)
    expect(await db.completions.count()).toBe(1)
    expect(await isCompleted(keep.id, tuesday)).toBe(true)
    expect(await db.relapses.count()).toBe(1)
    await permanentlyDeleteActivity(resolution.id)
    expect(await db.relapses.count()).toBe(0)
  })

  it('rolls back earlier child deletions when a later write fails', async () => {
    const { id } = await createActivity(daily)
    await markCompleted(id, monday)
    await updateSchedule(id, { type: 'scheduled', weekdays: [1] })
    vi.spyOn(db.activities, 'delete').mockImplementationOnce(() => {
      throw new Error('forced failure')
    })
    await expect(permanentlyDeleteActivity(id)).rejects.toThrow('forced failure')
    expect(await getActivity(id)).toBeDefined()
    expect(await isCompleted(id, monday)).toBe(true)
    expect(await db.scheduleVersions.count()).toBe(1)
  })
})
