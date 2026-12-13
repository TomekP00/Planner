import { useLiveQuery } from 'dexie-react-hooks'
import { listActiveActivities, listArchivedActivities } from '../database/repositories/activities'
import { listCategories } from '../database/repositories/categories'
import { getActivityHistory, readDay } from '../database/repositories/queries'
import { calculateStreak } from '../domain/streaks/streaks'
import type { LocalDate } from '../utils/localDate'

export function useDayView(date: LocalDate) {
  return useLiveQuery(() => readDay(date), [date])
}

export function useActivityStreak(id: string, reference: LocalDate) {
  return useLiveQuery(
    async () => calculateStreak(await getActivityHistory(id), reference),
    [id, reference],
  )
}

export function useActivities(archived = false) {
  return useLiveQuery(archived ? listArchivedActivities : listActiveActivities, [archived])
}

export function useCategories() {
  return useLiveQuery(listCategories, [])
}
