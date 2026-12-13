import { calendarDaysBetween, shiftDate, weekStart, type LocalDate } from '../../utils/localDate'
import type { Activity, ActivityHistory } from '../activities/models'
import { completionDates, weeklyProgress } from '../activities/progress'
import { isActiveOn, isScheduledOn } from '../activities/scheduling'

export type Streak = { current: number; longest: number }

function elapsedActiveDays(activity: Activity, from: LocalDate, until: LocalDate) {
  let days = calendarDaysBetween(from, until)
  for (const pause of activity.archivePeriods ?? []) {
    const start = pause.from > from ? pause.from : from
    const end = pause.until < until ? pause.until : until
    if (start < end) days -= calendarDaysBetween(start, end)
  }
  return days
}

function abstinenceStreak({ activity, relapses }: ActivityHistory, through: LocalDate): Streak {
  const dates = relapses
    .filter(
      (event) =>
        event.activityId === activity.id &&
        event.date <= through &&
        isActiveOn(activity, event.date),
    )
    .map((event) => event.date)
    .sort()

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

  const dates = completionDates(history)
  let current = 0
  let longest = 0

  if (activity.type === 'weeklyGoal') {
    for (let monday = weekStart(startDate); monday <= end; monday = shiftDate(monday, 7)) {
      const week = weeklyProgress(history, monday, end, dates)
      if (!week) continue
      if (week.achieved) {
        current++
        longest = Math.max(current, longest)
      } else if (week.sunday < end && monday >= startDate) {
        current = 0
      }
    }
  } else {
    for (let day = startDate; day <= end; day = shiftDate(day, 1)) {
      if (!isScheduledOn(history, day)) continue
      if (dates.has(day)) {
        current++
        longest = Math.max(current, longest)
      } else if (day < end) {
        current = 0
      }
    }
  }
  return { current, longest }
}
