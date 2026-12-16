import {
  addDays,
  differenceInCalendarDays,
  getISODay,
  isValid,
  parseISO,
  startOfISOWeek,
} from 'date-fns'

export type LocalDate = `${number}-${number}-${number}`
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7

export function localDateKey(date: Date): LocalDate {
  const year = date.getFullYear()
  if (!Number.isFinite(year)) throw new RangeError('Invalid local date')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${String(year).padStart(4, '0')}-${month}-${day}` as LocalDate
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

// Walk long histories without parsing the previous string again for every day.
export function* localDates(first: LocalDate, last: LocalDate) {
  const cursor = parseLocalDate(first)
  for (let key = first; key <= last; key = localDateKey(cursor)) {
    yield key
    if (key === last) break
    cursor.setDate(cursor.getDate() + 1)
  }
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
