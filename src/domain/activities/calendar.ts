import { shiftDate, weekStart, weekEnd, type LocalDate } from '../../utils/localDate'
import { abstinenceForDate, tasksForDate } from './dayView'
import type { ActivityHistory } from './models'
import { dailyTasks, weeklyGoalsForWeek, type dailyProgress } from './progress'
import { isMandatory } from './scheduling'

type Progress = ReturnType<typeof dailyProgress>
export type DayStatus = 'complete' | 'half' | 'partial' | 'missed' | 'neutral'

export function completionStatus(progress: Progress, date: LocalDate, today: LocalDate): DayStatus {
  if (date > today || !progress.mandatory) return 'neutral'
  if (!progress.completed) return date < today ? 'missed' : 'neutral'
  if (!progress.remaining) return 'complete'
  return progress.percentage >= 50 ? 'half' : 'partial'
}

export function calendarIndicators(
  histories: ActivityHistory[],
  first: LocalDate,
  last: LocalDate,
  today: LocalDate,
) {
  const plans = histories.filter(({ activity }) => isMandatory(activity))
  const indicators = new Map<LocalDate, { progress: Progress; status: DayStatus }>()
  for (let date = first; date <= last; date = shiftDate(date, 1)) {
    const { progress } = dailyTasks(plans, date)
    indicators.set(date, { progress, status: completionStatus(progress, date, today) })
  }
  return indicators
}

export function calendarDay(histories: ActivityHistory[], date: LocalDate, today: LocalDate) {
  const monday = weekStart(date)
  const sunday = weekEnd(date)
  const week: 'future' | 'finished' | 'ongoing' =
    monday > today ? 'future' : sunday < today ? 'finished' : 'ongoing'
  const habits = abstinenceForDate(histories, date, date > today ? today : date)
  return {
    ...tasksForDate(histories, date),
    week,
    weeklyGoals: weeklyGoalsForWeek(histories, date, today),
    // Only the latest relapse before the period is needed for the current run.
    // The full-history record belongs to the Today view.
    habits: habits.map(({ activity, streak, relapsedOnDate }) => ({
      activity,
      relapsedOnDate,
      current: date <= today ? streak.current : undefined,
    })),
    empty: histories.length === 0,
    beforeStart:
      histories.length > 0 && histories.every(({ activity }) => activity.startDate > date),
  }
}

export type CalendarDay = ReturnType<typeof calendarDay>
