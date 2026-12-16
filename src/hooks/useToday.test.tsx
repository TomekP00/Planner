import { StrictMode } from 'react'
import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useToday } from './useToday'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

it('refreshes the observed date on a time zone change at the same instant', () => {
  vi.useFakeTimers()
  vi.stubEnv('TZ', 'Europe/Warsaw')
  vi.setSystemTime(new Date('2026-01-11T23:30:00Z'))
  const { result, unmount } = renderHook(useToday)
  expect(result.current).toBe('2026-01-12')
  vi.stubEnv('TZ', 'America/New_York')
  act(() => {
    window.dispatchEvent(new Event('pageshow'))
  })
  expect(result.current).toBe('2026-01-11')
  unmount()
})

it('uses one foreground timer, refreshes after suspension and removes listeners on unmount', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 0, 11, 23, 59, 59))
  const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
  const add = vi.spyOn(window, 'addEventListener')
  const remove = vi.spyOn(window, 'removeEventListener')
  const documentAdd = vi.spyOn(document, 'addEventListener')
  const documentRemove = vi.spyOn(document, 'removeEventListener')
  const { result, unmount } = renderHook(useToday, { wrapper: StrictMode })
  expect(result.current).toBe('2026-01-11')
  act(() => {
    vi.advanceTimersByTime(1100)
  })
  expect(result.current).toBe('2026-01-12')
  visibility.mockReturnValue('hidden')
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
  vi.setSystemTime(new Date(2026, 0, 19, 6, 30))
  act(() => {
    window.dispatchEvent(new Event('focus'))
  })
  expect(result.current).toBe('2026-01-12')
  visibility.mockReturnValue('visible')
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('pageshow'))
    window.dispatchEvent(new Event('focus'))
  })
  expect(result.current).toBe('2026-01-19')
  function count(events: readonly (readonly unknown[])[], event: string) {
    return events.filter(([type]) => type === event).length
  }
  for (const name of ['focus', 'pageshow'])
    expect(count(add.mock.calls, name) - count(remove.mock.calls, name)).toBe(1)
  expect(
    count(documentAdd.mock.calls, 'visibilitychange') -
      count(documentRemove.mock.calls, 'visibilitychange'),
  ).toBe(1)
  unmount()
  for (const name of ['focus', 'pageshow'])
    expect(count(add.mock.calls, name)).toBe(count(remove.mock.calls, name))
  expect(count(documentAdd.mock.calls, 'visibilitychange')).toBe(
    count(documentRemove.mock.calls, 'visibilitychange'),
  )
})
