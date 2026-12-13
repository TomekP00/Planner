import type { LocalDate, Weekday } from '../../utils/localDate'

export type MandatorySchedule =
  { type: 'daily' } | { type: 'scheduled'; weekdays: readonly Weekday[] }

export type WeeklySchedule = { type: 'weeklyGoal'; target: number }
export type PositiveSchedule = MandatorySchedule | WeeklySchedule
export type Schedule = PositiveSchedule | { type: 'abstinence' }

export type ActivityMetadata = {
  name: string
  description?: string
  categoryId?: string
  priority?: 'low' | 'medium' | 'high'
  icon?: string
}

type Configuration =
  (PositiveSchedule & { trackStreak?: boolean }) | { type: 'abstinence'; trackStreak?: never }

export type NewActivity = ActivityMetadata & Configuration & { startDate?: LocalDate }

export type Activity = ActivityMetadata &
  Configuration & {
    id: string
    sortOrder: number
    createdAt: number
    updatedAt: number
    startDate: LocalDate
    archivedOn?: LocalDate
    archivePeriods?: { from: LocalDate; until: LocalDate }[]
  }

export type ScheduleVersion = {
  id: string
  activityId: string
  effectiveFrom: LocalDate
  schedule: PositiveSchedule
}

export type OccurrenceChange =
  { kind: 'skip' } | { kind: 'override'; name?: string; description?: string }

export type OccurrenceException = OccurrenceChange & {
  id: string
  activityId: string
  date: LocalDate
}

type DatedEvent = {
  id: string
  activityId: string
  date: LocalDate
  createdAt: number
}

export type Completion = DatedEvent
export type Relapse = DatedEvent

export type Category = {
  id: string
  name: string
  color?: string
  icon?: string
  sortOrder: number
}

export type Settings = {
  id: string
  showCompleted?: boolean
}

// Read models assembled from the tables. These are never written back as a snapshot.
export type ActivityPlan = {
  activity: Activity
  versions: ScheduleVersion[]
  exceptions: OccurrenceException[]
}

export type ActivityHistory = ActivityPlan & {
  completions: Completion[]
  relapses: Relapse[]
}
