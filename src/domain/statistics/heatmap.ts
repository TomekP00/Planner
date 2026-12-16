import { shiftDate, weekStart, type LocalDate } from '../../utils/localDate'
import { completionStatus } from '../activities/calendar'
import type { DailySummaries, Summary } from './statistics'

export type HeatmapWeeks = 20 | 52

export function intensity(day: Summary | undefined, date: LocalDate, today: LocalDate) {
  if (!day) return 'neutral'
  const state = completionStatus(day, date, today)
  if (state === 'half') return day.percentage >= 75 ? 'high' : 'medium'
  return state === 'partial' ? 'low' : state
}

export function heatmap(days: DailySummaries, today: LocalDate, weeks: HeatmapWeeks = 20) {
  const first = shiftDate(weekStart(today), -7 * (weeks - 1))
  return Array.from({ length: weeks * 7 }, (_, index) => {
    const date = shiftDate(first, index)
    const day = date > today ? undefined : days.get(date)
    return { date, day, state: intensity(day, date, today) }
  })
}
