import type { LocalDate } from '../../utils/localDate'
import { calculateStreak } from '../streaks/streaks'
import type { ActivityHistory } from './models'
import { dailyTasks, weeklyGoalsForWeek } from './progress'
import { isActiveOn } from './scheduling'

export function abstinenceForDate(histories: readonly ActivityHistory[], date: LocalDate) {
  return histories
    .flatMap((history) => {
      const { activity } = history
      if (activity.type !== 'abstinence' || !isActiveOn(activity, date)) return []
      return [{ activity, streak: calculateStreak(history, date) }]
    })
    .sort((a, b) => a.activity.sortOrder - b.activity.sortOrder)
}

export function dayView(histories: readonly ActivityHistory[], date: LocalDate) {
  const weeklyGoals = weeklyGoalsForWeek(histories, date).filter(({ activity }) =>
    isActiveOn(activity, date),
  )
  return {
    ...dailyTasks(histories, date),
    weeklyGoals,
    abstinence: abstinenceForDate(histories, date),
  }
}
