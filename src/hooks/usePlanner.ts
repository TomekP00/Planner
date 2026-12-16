import { useLiveQuery } from 'dexie-react-hooks'
import { listCategories } from '../database/repositories/categories'
import { getActivityHistory, readDay } from '../database/repositories/queries'
import { calculateStreak, streakUnit } from '../domain/streaks/streaks'
import type { LocalDate } from '../utils/localDate'

export function useDayView(date: LocalDate, today: LocalDate) {
  return useLiveQuery(() => readDay(date, today), [date, today])
}

export function useActivityStreak(id: string, reference: LocalDate) {
  return useLiveQuery(async () => {
    const history = await getActivityHistory(id)
    return { ...calculateStreak(history, reference), unit: streakUnit(history, reference) }
  }, [id, reference])
}

export function useCategories() {
  return useLiveQuery(listCategories, [])
}
