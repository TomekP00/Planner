// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import {
  calendarDaysBetween,
  localDateKey,
  localDates,
  nextMonday,
  parseLocalDate,
  shiftDate,
  weekday,
  weekEnd,
  weekStart,
} from './localDate'

beforeAll(() => vi.stubEnv('TZ', 'Europe/Warsaw'))
afterAll(() => vi.unstubAllEnvs())

describe('local calendar dates', () => {
  it('iterates inclusive local days through clock changes, leap days and year boundaries', () => {
    expect([...localDates('2026-03-28', '2026-03-30')]).toEqual([
      '2026-03-28',
      '2026-03-29',
      '2026-03-30',
    ])
    expect([...localDates('2026-10-24', '2026-10-26')]).toEqual([
      '2026-10-24',
      '2026-10-25',
      '2026-10-26',
    ])
    expect([...localDates('2024-02-28', '2024-03-01')]).toEqual([
      '2024-02-28',
      '2024-02-29',
      '2024-03-01',
    ])
    expect([...localDates('2025-12-31', '2026-01-01')]).toEqual(['2025-12-31', '2026-01-01'])
    expect([...localDates('2026-01-02', '2026-01-01')]).toEqual([])
  })

  it('uses local fields around midnight', () => {
    expect(localDateKey(new Date(2026, 0, 1, 0, 1))).toBe('2026-01-01')
    expect(parseLocalDate('2026-06-02').getHours()).toBe(0)
  })

  it('includes both Monday and Sunday in one week across a month', () => {
    expect(weekday('2026-03-30')).toBe(1)
    expect(weekday('2026-04-05')).toBe(7)
    expect(weekStart('2026-03-30')).toBe('2026-03-30')
    expect(weekEnd('2026-03-30')).toBe('2026-04-05')
    expect(weekStart('2026-04-05')).toBe('2026-03-30')
    expect(nextMonday('2026-03-30')).toBe('2026-04-06')
  })

  it('resolves a week across years', () => {
    expect(weekStart('2027-01-01')).toBe('2026-12-28')
    expect(weekEnd('2026-12-31')).toBe('2027-01-03')
    expect(nextMonday('2027-01-03')).toBe('2027-01-04')
  })

  it('includes leap days only in leap years', () => {
    expect(shiftDate('2024-02-28', 1)).toBe('2024-02-29')
    expect(shiftDate('2024-03-01', -1)).toBe('2024-02-29')
    expect(shiftDate('2025-02-28', 1)).toBe('2025-03-01')
  })

  it.each([
    '2025-02-29',
    '2026-04-31',
    '2026-13-01',
    '2026-00-10',
    '2026-2-03',
    '2026-02-02T00:00:00Z',
    '',
  ])('rejects invalid date %s', (date) => {
    expect(() => parseLocalDate(date)).toThrow(RangeError)
  })

  it('counts calendar days over the 23-hour Warsaw spring day', () => {
    expect(parseLocalDate('2026-03-29').getTimezoneOffset()).toBe(-60)
    expect(parseLocalDate('2026-03-30').getTimezoneOffset()).toBe(-120)
    expect(calendarDaysBetween('2026-03-28', '2026-03-30')).toBe(2)
    expect(shiftDate('2026-03-29', 1)).toBe('2026-03-30')
  })

  it('counts calendar days over the 25-hour Warsaw autumn day', () => {
    expect(parseLocalDate('2026-10-25').getTimezoneOffset()).toBe(-120)
    expect(parseLocalDate('2026-10-26').getTimezoneOffset()).toBe(-60)
    expect(calendarDaysBetween('2026-10-24', '2026-10-26')).toBe(2)
    expect(shiftDate('2026-10-25', 1)).toBe('2026-10-26')
  })
})
