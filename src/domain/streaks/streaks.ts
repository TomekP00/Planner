import { calendarDaysBetween, type LocalDate } from '../../utils/localDate'
import type { Activity, ActivityHistory } from '../activities/models'
import { mandatoryResults, relapseDates, weeklyResults, type Outcome } from '../activities/progress'

export type Streak = { current: number; longest: number }

export type StreakUnit = 'days' | 'weeks' | 'occurrences'

export function streakUnit(
  { activity, versions }: ActivityHistory,
  through: LocalDate,
): StreakUnit {
  if (activity.type === 'weeklyGoal') return 'weeks'
  if (
    activity.type === 'scheduled' ||
    versions.some(
      (version) => version.effectiveFrom <= through && version.schedule.type === 'scheduled',
    )
  ) {
    return 'occurrences'
  }
  return 'days'
}

function elapsedActiveDays(activity: Activity, from: LocalDate, until: LocalDate) {
  let days = calendarDaysBetween(from, until)
  for (const pause of activity.archivePeriods ?? []) {
    const start = pause.from > from ? pause.from : from
    const end = pause.until < until ? pause.until : until
    if (start < end) days -= calendarDaysBetween(start, end)
  }
  return days
}

function abstinenceStreak(history: ActivityHistory, through: LocalDate): Streak {
  const { activity } = history
  const dates = relapseDates(history, through)

  let start = activity.startDate
  let longest = 0
  for (const date of dates) {
    longest = Math.max(longest, elapsedActiveDays(activity, start, date))
    start = date
  }
  const current = elapsedActiveDays(activity, start, through)
  return { current, longest: Math.max(longest, current) }
}

export function calculateStreak(history: ActivityHistory, reference: LocalDate): Streak {
  const { activity } = history
  const { startDate, archivedOn } = activity
  const end = archivedOn && archivedOn < reference ? archivedOn : reference
  const empty = { current: 0, longest: 0 }
  if (end < startDate) return empty
  if (activity.type === 'abstinence') return abstinenceStreak(history, end)
  if (!activity.trackStreak || !history.completions.length) return empty

  return positiveStreak(
    activity.type === 'weeklyGoal' ? weeklyResults(history, end) : mandatoryResults(history, end),
  )
}

export function positiveStreak(results: Iterable<{ outcome: Outcome | 'excluded' }>): Streak {
  let current = 0
  let longest = 0
  for (const { outcome } of results) {
    if (outcome === 'completed') {
      current++
      longest = Math.max(longest, current)
    } else if (outcome === 'missed') {
      current = 0
    }
  }
  return { current, longest }
}
