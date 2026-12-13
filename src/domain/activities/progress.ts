import { shiftDate, weekStart, type LocalDate } from '../../utils/localDate'
import type { Activity, ActivityHistory, MandatorySchedule } from './models'
import { activitiesForDate, isActiveOn, isMandatory, scheduleOn } from './scheduling'

export function completionDates({ activity, completions }: ActivityHistory) {
  return new Set(
    completions.filter((entry) => entry.activityId === activity.id).map((entry) => entry.date),
  )
}

export function dailyProgress(mandatory: number, completed: number) {
  return {
    mandatory,
    completed,
    remaining: mandatory - completed,
    percentage: mandatory === 0 ? 0 : Math.round((completed / mandatory) * 100),
  }
}

export function dailyTasks(histories: readonly ActivityHistory[], date: LocalDate) {
  const done = new Set<string>()
  for (const { activity, completions } of histories) {
    if (completions.some((entry) => entry.activityId === activity.id && entry.date === date)) {
      done.add(activity.id)
    }
  }
  const mandatory = activitiesForDate(histories, date).filter(isMandatory)
  const pending: (Activity & MandatorySchedule)[] = []
  const completed: (Activity & MandatorySchedule)[] = []
  for (const activity of mandatory) {
    if (done.has(activity.id)) completed.push(activity)
    else pending.push(activity)
  }
  return { pending, completed, progress: dailyProgress(mandatory.length, completed.length) }
}

// A week is relevant if at least one of its days is active, even for a midweek start.
export function weeklyProgress(
  history: ActivityHistory,
  date: LocalDate,
  through?: LocalDate,
  dates: ReadonlySet<LocalDate> = completionDates(history),
) {
  const { activity } = history
  if (activity.type !== 'weeklyGoal') return undefined
  const monday = weekStart(date)
  const sunday = shiftDate(monday, 6)
  const schedule = scheduleOn(history, monday)
  if (schedule.type !== 'weeklyGoal') return undefined
  let count = 0
  let activeDays = 0
  for (let day = monday; day <= sunday; day = shiftDate(day, 1)) {
    if (!isActiveOn(activity, day)) continue
    activeDays++
    if ((!through || day <= through) && dates.has(day)) count++
  }
  if (!activeDays) return undefined
  const { target } = schedule
  return { monday, sunday, count, target, achieved: count >= target }
}

export function weeklyGoalsForWeek(histories: readonly ActivityHistory[], date: LocalDate) {
  return histories
    .flatMap((history) => {
      const { activity, completions } = history
      if (activity.type !== 'weeklyGoal') return []
      const progress = weeklyProgress(history, date)
      if (!progress) return []
      const completedOnDate = completions.some(
        (entry) => entry.activityId === activity.id && entry.date === date,
      )
      return [{ activity: { ...activity, target: progress.target }, progress, completedOnDate }]
    })
    .sort((a, b) => a.activity.sortOrder - b.activity.sortOrder)
}
