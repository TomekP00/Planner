import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { readCalendarRange } from '../database/repositories/queries'
import { calendarDay } from '../domain/activities/calendar'
import type { LocalDate } from '../utils/localDate'

export function useCalendar(first: LocalDate, last: LocalDate, date: LocalDate, today: LocalDate) {
  const period = useLiveQuery(() => readCalendarRange(first, last, today), [first, last, today])
  return useMemo(() => {
    // Dexie can retain the previous result while the new range opens.
    if (!period || period.first !== first || period.last !== last || period.today !== today) return
    return { indicators: period.indicators, day: calendarDay(period.histories, date, today) }
  }, [period, first, last, date, today])
}
