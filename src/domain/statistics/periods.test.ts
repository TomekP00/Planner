// @vitest-environment node
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import type { LocalDate } from '../../utils/localDate'
import { adjacentPeriod, periodRange, trendIntervals, type Period } from './periods'

beforeAll(() => vi.stubEnv('TZ', 'Europe/Warsaw'))
afterAll(() => vi.unstubAllEnvs())

const today = '2026-01-02'
function range(period: Period, anchor: LocalDate = today) {
  return periodRange(period, anchor, today, '2023-02-14')
}

it('uses Monday, the start of the month, New Year or the first start date and stops at today', () => {
  expect(range('week')).toEqual({ first: '2025-12-29', last: today })
  expect(range('month')).toEqual({ first: '2026-01-01', last: today })
  expect(range('year')).toEqual({ first: '2026-01-01', last: today })
  expect(range('all')).toEqual({ first: '2023-02-14', last: today })
  expect(range('month', '2027-01-03')).toEqual(range('month'))
  expect(range('week', '2025-12-28')).toEqual({ first: '2025-12-22', last: '2025-12-28' })
  expect(range('year', '2024-02-29')).toEqual({ first: '2024-01-01', last: '2024-12-31' })
  expect(adjacentPeriod('week', '2025-12-29', 1)).toBe('2026-01-05')
  expect(adjacentPeriod('month', '2026-01-01', -1)).toBe('2025-12-01')
  expect(adjacentPeriod('year', '2026-01-01', -1)).toBe('2025-01-01')
})

it('clips both boundary weeks in a leap month and uses the right size for long histories', () => {
  const february = range('month', '2024-02-19')
  expect(trendIntervals('month', february)).toEqual({
    unit: 'week',
    intervals: [
      { first: '2024-02-01', last: '2024-02-04' },
      { first: '2024-02-05', last: '2024-02-11' },
      { first: '2024-02-12', last: '2024-02-18' },
      { first: '2024-02-19', last: '2024-02-25' },
      { first: '2024-02-26', last: '2024-02-29' },
    ],
  })
  expect(trendIntervals('year', range('year', '2024-05-01')).intervals[1]).toEqual(february)
  expect(trendIntervals('week', range('week')).intervals).toHaveLength(5)
  expect(trendIntervals('year', range('year')).intervals).toHaveLength(1)
  expect(trendIntervals('all', range('all')).unit).toBe('year')
  const months = trendIntervals('all', { first: '2025-12-24', last: today })
  expect(months).toEqual({
    unit: 'month',
    intervals: [{ first: '2025-12-24', last: '2025-12-31' }, range('month')],
  })
})

it.each(['2025-03-30', '2025-10-26'] as const)(
  'keeps seven local dates across the clock change on %s',
  (date) => {
    const { intervals } = trendIntervals('week', range('week', date))
    expect(intervals).toHaveLength(7)
    expect(intervals[6]).toEqual({ first: date, last: date })
    expect(new Set(intervals.map((interval) => interval.first)).size).toBe(7)
  },
)
