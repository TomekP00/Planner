import type { ActivityHistory, NewActivity, PositiveSchedule } from '../domain/activities/models'
import type { LocalDate } from '../utils/localDate'

// 5 January 2026 is a Monday. All events are deliberately independent of the wall clock.
export function history(input: NewActivity, dates: LocalDate[] = [], id = 'a'): ActivityHistory {
  const events = dates.map((date, index) => ({
    id: String(index),
    activityId: id,
    date,
    createdAt: 0,
  }))
  return {
    activity: {
      ...input,
      id,
      sortOrder: 0,
      createdAt: 0,
      updatedAt: 0,
      startDate: input.startDate ?? '2026-01-05',
    },
    versions: [],
    exceptions: [],
    completions: input.type === 'abstinence' ? [] : events,
    relapses: input.type === 'abstinence' ? events : [],
  }
}

export function version(effectiveFrom: LocalDate, schedule: PositiveSchedule) {
  return { id: effectiveFrom, activityId: 'a', effectiveFrom, schedule }
}

export function skip(date: LocalDate) {
  return { id: date, activityId: 'a', date, kind: 'skip' as const }
}
