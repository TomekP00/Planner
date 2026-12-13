import 'fake-indexeddb/auto'
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { db } from '../database/db'
import { createActivity } from '../database/repositories/activities'
import { createCategory } from '../database/repositories/categories'
import { markCompleted, removeCompletion } from '../database/repositories/history'
import { useActivities, useActivityStreak, useCategories, useDayView } from './usePlanner'

afterEach(() => {
  vi.useRealTimers()
  db.close()
})

it('reacts to database changes without a second copy of planner state', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 7, 12))
  const date = '2026-01-07'
  const category = await createCategory({ name: 'Learning' })
  const { id } = await createActivity({
    type: 'daily',
    name: 'Read',
    trackStreak: true,
    categoryId: category.id,
  })

  const hook = renderHook(() => ({
    day: useDayView(date),
    streak: useActivityStreak(id, date),
    active: useActivities(),
    categories: useCategories(),
  }))
  await waitFor(() => {
    expect(hook.result.current.day?.pending).toHaveLength(1)
    expect(hook.result.current.streak?.current).toBe(0)
    expect(hook.result.current.active?.[0]?.id).toBe(id)
    expect(hook.result.current.categories).toEqual([category])
  })

  await act(async () => {
    await markCompleted(id, date)
  })
  await waitFor(() => {
    expect(hook.result.current.day?.progress.percentage).toBe(100)
    expect(hook.result.current.streak?.current).toBe(1)
  })
  await act(async () => {
    await removeCompletion(id, date)
  })
  await waitFor(() => {
    expect(hook.result.current.day?.progress.percentage).toBe(0)
    expect(hook.result.current.streak?.current).toBe(0)
  })
  hook.unmount()
})
