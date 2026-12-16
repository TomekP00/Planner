import type { LocalDate } from '../../utils/localDate'
import { calculateStreak } from '../streaks/streaks'
import type { ActivityHistory } from './models'
import { dailyTasks, weeklyGoalsForWeek } from './progress'
import { isActiveOn, isMandatory } from './scheduling'

export function abstinenceForDate(
  histories: readonly ActivityHistory[],
  date: LocalDate,
  through = date,
) {
  return histories
    .flatMap((history) => {
      const { activity } = history
      if (activity.type !== 'abstinence' || !isActiveOn(activity, date)) return []
      return [
        {
          activity,
          streak: calculateStreak(history, through),
          relapsedOnDate: history.relapses.some(
            (event) => event.activityId === activity.id && event.date === date,
          ),
        },
      ]
    })
    .sort((a, b) => a.activity.sortOrder - b.activity.sortOrder)
}

export function tasksForDate(histories: readonly ActivityHistory[], date: LocalDate) {
  return {
    ...dailyTasks(histories, date),
    hasActivities: histories.some(
      ({ activity }) => !activity.archivedOn || isActiveOn(activity, date),
    ),
    skipped: histories
      .filter(
        ({ activity, exceptions }) =>
          isMandatory(activity) &&
          isActiveOn(activity, date) &&
          exceptions.some(
            (item) => item.activityId === activity.id && item.date === date && item.kind === 'skip',
          ),
      )
      .map(({ activity }) => activity)
      .sort((a, b) => a.sortOrder - b.sortOrder),
  }
}

export function dayView(histories: readonly ActivityHistory[], date: LocalDate, through = date) {
  const weeklyGoals = weeklyGoalsForWeek(histories, date).filter(({ activity }) =>
    isActiveOn(activity, date),
  )
  return {
    ...tasksForDate(histories, date),
    weeklyGoals,
    abstinence: abstinenceForDate(histories, date, through),
  }
}
