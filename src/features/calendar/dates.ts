import { addMonths, endOfMonth, format, startOfMonth } from 'date-fns'
import { pl } from 'date-fns/locale/pl'
import {
  localDateKey,
  parseLocalDate,
  shiftDate,
  weekEnd,
  weekStart,
  type LocalDate,
} from '../../utils/localDate'

export type CalendarView = 'month' | 'week'
export const weekdayNames = ['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Ndz']

export function polishDate(date: LocalDate, pattern = 'EEEE, d MMMM yyyy') {
  return format(parseLocalDate(date), pattern, { locale: pl })
}

export function calendarRange(selected: LocalDate, view: CalendarView) {
  const date = parseLocalDate(selected)
  const first = weekStart(view === 'month' ? localDateKey(startOfMonth(date)) : selected)
  const last = weekEnd(view === 'month' ? localDateKey(endOfMonth(date)) : selected)
  const label = view === 'month' ? polishDate(selected, 'LLLL yyyy') : rangeLabel(first, last)
  return { first, last, label }
}

export function rangeLabel(first: LocalDate, last: LocalDate) {
  if (first === last) return polishDate(first, 'd MMMM yyyy')
  const sameYear = first.slice(0, 4) === last.slice(0, 4)
  const sameMonth = first.slice(0, 7) === last.slice(0, 7)
  const start = polishDate(first, sameMonth ? 'd' : sameYear ? 'd MMM' : 'd MMM yyyy')
  const end = polishDate(last, sameMonth ? 'd MMMM yyyy' : 'd MMM yyyy')
  return start + '-' + end
}

export function movePeriod(date: LocalDate, view: CalendarView, direction: 1 | -1) {
  return view === 'week'
    ? shiftDate(date, direction * 7)
    : localDateKey(addMonths(parseLocalDate(date), direction))
}

export function keyboardDate(date: LocalDate, key: string, view: CalendarView) {
  switch (key) {
    case 'ArrowLeft':
      return shiftDate(date, -1)
    case 'ArrowRight':
      return shiftDate(date, 1)
    case 'ArrowUp':
      return shiftDate(date, -7)
    case 'ArrowDown':
      return shiftDate(date, 7)
    case 'Home':
      return weekStart(date)
    case 'End':
      return weekEnd(date)
    case 'PageUp':
      return movePeriod(date, view, -1)
    case 'PageDown':
      return movePeriod(date, view, 1)
  }
}
