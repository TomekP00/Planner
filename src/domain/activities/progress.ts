import { localDates, shiftDate, weekStart, type LocalDate } from '../../utils/localDate'
import type { Activity, ActivityHistory, MandatorySchedule } from './models'
import { activitiesForDate, isActiveOn, isMandatory, isScheduledOn, scheduleOn } from './scheduling'

function completionDates({ activity, completions }: ActivityHistory) {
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
function weeklyResult(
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

  const days = Array.from({ length: 7 }, (_, index) => {
    const day = shiftDate(monday, index)
    const active = isActiveOn(activity, day)
    return { date: day, active, done: active && (!through || day <= through) && dates.has(day) }
  })
  if (!days.some((day) => day.active)) return undefined
  const { target } = schedule
  const count = days.filter((day) => day.done).length
  return { progress: { monday, sunday, count, target, achieved: count >= target }, days }
}

export function weeklyProgress(
  history: ActivityHistory,
  date: LocalDate,
  through?: LocalDate,
  dates?: ReadonlySet<LocalDate>,
) {
  return weeklyResult(history, date, through, dates)?.progress
}

export function weeklyGoalsForWeek(
  histories: readonly ActivityHistory[],
  date: LocalDate,
  through?: LocalDate,
) {
  return histories
    .flatMap((history) => {
      const { activity } = history
      if (activity.type !== 'weeklyGoal') return []
      const result = weeklyResult(history, date, through)
      if (!result) return []
      const { progress, days } = result
      const completedOnDate = days.some((day) => day.date === date && day.done)
      return [
        { activity: { ...activity, target: progress.target }, progress, completedOnDate, days },
      ]
    })
    .sort((a, b) => a.activity.sortOrder - b.activity.sortOrder)
}

// The streak engine and statistics consume the same eligible history in date order.
export type Outcome = 'completed' | 'missed' | 'pending'

export function* mandatoryResults(history: ActivityHistory, through: LocalDate) {
  const { activity } = history
  const dates = completionDates(history)
  for (const date of localDates(activity.startDate, through)) {
    if (activity.archivedOn && date >= activity.archivedOn) break
    if (!isScheduledOn(history, date)) continue
    const outcome: Outcome = dates.has(date) ? 'completed' : date < through ? 'missed' : 'pending'
    yield { date, outcome }
  }
}

export type WeeklyResult = NonNullable<ReturnType<typeof weeklyProgress>> & {
  outcome: Outcome | 'excluded'
}

export function* weeklyResults(
  history: ActivityHistory,
  through: LocalDate,
): Generator<WeeklyResult> {
  const { startDate, archivedOn } = history.activity
  const dates = completionDates(history)
  for (let monday = weekStart(startDate); monday <= through; monday = shiftDate(monday, 7)) {
    if (archivedOn && monday >= archivedOn) break
    const week = weeklyProgress(history, monday, through, dates)
    if (!week) continue
    // An incomplete first week can earn credit but cannot break a streak.
    const outcome = week.achieved
      ? 'completed'
      : week.sunday >= through
        ? 'pending'
        : monday < startDate
          ? 'excluded'
          : 'missed'
    yield { ...week, outcome }
  }
}

export function relapseDates({ activity, relapses }: ActivityHistory, through: LocalDate) {
  return relapses
    .filter(
      (event) =>
        event.activityId === activity.id &&
        event.date <= through &&
        isActiveOn(activity, event.date),
    )
    .map((event) => event.date)
    .sort()
}
