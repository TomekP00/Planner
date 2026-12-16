import { describe, expect, it } from 'vitest'
import { calendarRange, keyboardDate, movePeriod, polishDate } from './dates'
import { calendarDaysBetween, type LocalDate } from '../../utils/localDate'

describe('calendar periods', () => {
  it.each([
    ['2021-02-14', '2021-02-01', '2021-02-28', 4],
    ['2024-02-29', '2024-01-29', '2024-03-03', 5],
    ['2026-03-14', '2026-02-23', '2026-04-05', 6],
    ['2026-12-01', '2026-11-30', '2027-01-03', 5],
  ] as const)('uses whole ISO weeks around %s', (selected, first, last, rows) => {
    const range = calendarRange(selected, 'month')
    expect(range).toMatchObject({ first, last })
    expect(calendarDaysBetween(range.first, range.last) + 1).toBe(rows * 7)
  })

  it('moves by months with clamping, or the same weekday across years', () => {
    expect(movePeriod('2024-01-31', 'month', 1)).toBe('2024-02-29')
    expect(movePeriod('2025-03-31', 'month', -1)).toBe('2025-02-28')
    expect(movePeriod('2025-12-31', 'month', 1)).toBe('2026-01-31')
    expect(movePeriod('2026-12-30', 'week', 1)).toBe('2027-01-06')
    expect(movePeriod('2027-01-01', 'week', -1)).toBe('2026-12-25')
    const range = calendarRange('2027-01-01', 'week')
    expect(range).toMatchObject({ first: '2026-12-28', last: '2027-01-03' })
    expect(range.label).toMatch(/2026.*2027/)
    expect(calendarRange('2024-02-14', 'month').label).toBe('luty 2024')
    expect(polishDate('2024-02-29')).toBe('czwartek, 29 lutego 2024')
  })

  it('moves with arrows, home, end and page keys through calendar boundaries', () => {
    const date: LocalDate = '2026-12-31'
    expect(keyboardDate(date, 'ArrowRight', 'month')).toBe('2027-01-01')
    expect(keyboardDate(date, 'ArrowUp', 'week')).toBe('2026-12-24')
    expect(keyboardDate(date, 'Home', 'month')).toBe('2026-12-28')
    expect(keyboardDate(date, 'End', 'month')).toBe('2027-01-03')
    expect(keyboardDate(date, 'PageDown', 'week')).toBe('2027-01-07')
    expect(keyboardDate(date, 'PageUp', 'month')).toBe('2026-11-30')
  })
})
