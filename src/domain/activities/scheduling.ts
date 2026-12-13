import { weekday, type LocalDate } from '../../utils/localDate'
import type { Activity, ActivityPlan, MandatorySchedule, Schedule, ScheduleVersion } from './models'

export function isActiveOn(activity: Activity, date: LocalDate) {
  return (
    date >= activity.startDate &&
    (!activity.archivedOn || date < activity.archivedOn) &&
    !activity.archivePeriods?.some(({ from, until }) => from <= date && date < until)
  )
}

// The activity holds the original schedule. Changes can arrive in any order.
export function scheduleOn({ activity, versions }: ActivityPlan, date: LocalDate): Schedule {
  let latest: ScheduleVersion | undefined
  for (const version of versions) {
    if (
      version.activityId === activity.id &&
      version.effectiveFrom <= date &&
      (!latest || version.effectiveFrom > latest.effectiveFrom)
    ) {
      latest = version
    }
  }
  if (latest) return latest.schedule
  switch (activity.type) {
    case 'weeklyGoal':
      return { type: 'weeklyGoal', target: activity.target }
    case 'scheduled':
      return { type: 'scheduled', weekdays: activity.weekdays }
    default:
      return { type: activity.type }
  }
}

export function isMandatory(activity: Activity): activity is Activity & MandatorySchedule {
  return activity.type === 'daily' || activity.type === 'scheduled'
}

export function occurrenceOn(plan: ActivityPlan, date: LocalDate): Activity | undefined {
  const { activity, exceptions } = plan
  if (!isActiveOn(activity, date)) return undefined
  if (activity.type === 'abstinence') return activity

  const schedule = scheduleOn(plan, date)
  if (schedule.type === 'abstinence') return undefined
  if (schedule.type === 'weeklyGoal')
    return { ...activity, target: schedule.target, type: 'weeklyGoal' }

  const change = exceptions.find((item) => item.activityId === activity.id && item.date === date)
  if (change?.kind === 'skip') return undefined
  if (!change && schedule.type === 'scheduled' && !schedule.weekdays.includes(weekday(date))) {
    return undefined
  }

  return {
    ...activity,
    ...schedule,
    name: change?.name ?? activity.name,
    description: change?.description ?? activity.description,
  }
}

export function isScheduledOn(plan: ActivityPlan, date: LocalDate) {
  return occurrenceOn(plan, date) !== undefined
}

export function activitiesForDate(plans: readonly ActivityPlan[], date: LocalDate) {
  const active: Activity[] = []
  for (const plan of plans) {
    const occurrence = occurrenceOn(plan, date)
    if (occurrence) active.push(occurrence)
  }
  return active.sort((a, b) => a.sortOrder - b.sortOrder)
}
