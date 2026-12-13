import {
  addDays,
  differenceInCalendarDays,
  format,
  getISODay,
  isValid,
  parseISO,
  startOfISOWeek,
} from 'date-fns'

export type LocalDate = `${number}-${number}-${number}`
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7

export function localDateKey(date: Date): LocalDate {
  return format(date, 'yyyy-MM-dd') as LocalDate
}

export function parseLocalDate(value: string) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) {
    throw new RangeError('Expected a local date in YYYY-MM-DD format')
  }
  const date = parseISO(value)
  if (!isValid(date)) throw new RangeError('Invalid local date')
  return date
}

export function shiftDate(date: LocalDate, days: number) {
  return localDateKey(addDays(parseLocalDate(date), days))
}

export function calendarDaysBetween(start: LocalDate, end: LocalDate) {
  return differenceInCalendarDays(parseLocalDate(end), parseLocalDate(start))
}

export function weekday(date: LocalDate) {
  return getISODay(parseLocalDate(date)) as Weekday
}

export function weekStart(date: LocalDate) {
  return localDateKey(startOfISOWeek(parseLocalDate(date)))
}

export function weekEnd(date: LocalDate) {
  return shiftDate(weekStart(date), 6)
}

export function nextMonday(date: LocalDate) {
  return shiftDate(weekStart(date), 7)
}
