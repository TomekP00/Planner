import {
  addMonths,
  addYears,
  differenceInCalendarMonths,
  endOfMonth,
  endOfYear,
  startOfMonth,
  startOfYear,
} from 'date-fns'
import {
  localDateKey,
  parseLocalDate,
  shiftDate,
  weekEnd,
  weekStart,
  type LocalDate,
} from '../../utils/localDate'

export type Period = 'week' | 'month' | 'year' | 'all'
export type DateRange = { first: LocalDate; last: LocalDate }

export function periodRange(
  period: Period,
  anchor: LocalDate,
  today: LocalDate,
  earliest: LocalDate,
): DateRange {
  if (period === 'all') return { first: earliest, last: today }
  const key = anchor > today ? today : anchor
  const date = parseLocalDate(key)
  const first =
    period === 'week'
      ? weekStart(key)
      : localDateKey(period === 'month' ? startOfMonth(date) : startOfYear(date))
  const end =
    period === 'week'
      ? weekEnd(key)
      : localDateKey(period === 'month' ? endOfMonth(date) : endOfYear(date))
  return { first, last: end > today ? today : end }
}

export function adjacentPeriod(period: Period, first: LocalDate, direction: 1 | -1) {
  if (period === 'all') return first
  if (period === 'week') return shiftDate(first, 7 * direction)
  const date = parseLocalDate(first)
  return localDateKey(period === 'month' ? addMonths(date, direction) : addYears(date, direction))
}

export function trendIntervals(period: Period, range: DateRange) {
  const { first, last } = range
  const yearly =
    period === 'all' &&
    differenceInCalendarMonths(parseLocalDate(last), parseLocalDate(first)) >= 24
  const unit = period === 'week' ? 'day' : period === 'month' ? 'week' : yearly ? 'year' : 'month'
  const intervals: DateRange[] = []
  let start = first
  while (start <= last) {
    const end =
      unit === 'day'
        ? start
        : unit === 'week'
          ? weekEnd(start)
          : localDateKey(
              unit === 'month'
                ? endOfMonth(parseLocalDate(start))
                : endOfYear(parseLocalDate(start)),
            )
    intervals.push({ first: start, last: end > last ? last : end })
    start = shiftDate(end, 1)
  }
  return { unit, intervals } as const
}
