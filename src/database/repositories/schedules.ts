import type {
  OccurrenceChange,
  OccurrenceException,
  PositiveSchedule,
  ScheduleVersion,
} from '../../domain/activities/models'
import { isActiveOn, isMandatory } from '../../domain/activities/scheduling'
import { validateChange, validateSchedule } from '../../domain/activities/validation'
import {
  localDateKey,
  nextMonday,
  parseLocalDate,
  weekday,
  weekStart,
  type LocalDate,
} from '../../utils/localDate'
import { db } from '../db'
import { requireActivity } from './activities'

export function updateSchedule(activityId: string, input: PositiveSchedule, effective?: LocalDate) {
  return db.transaction('rw', db.activities, db.scheduleVersions, async () => {
    const activity = await requireActivity(activityId)
    const schedule = validateSchedule(input)
    const weekly = activity.type === 'weeklyGoal'
    if (
      activity.type === 'abstinence' ||
      schedule.type === 'abstinence' ||
      weekly !== (schedule.type === 'weeklyGoal')
    ) {
      throw new Error('Cannot change between daily tasks, weekly goals and abstinence')
    }

    const today = localDateKey(new Date())
    const earliest = weekly ? weekStart(activity.startDate) : activity.startDate
    const defaultDate = weekly ? nextMonday(today) : today
    const effectiveFrom = effective ?? (defaultDate < earliest ? earliest : defaultDate)
    parseLocalDate(effectiveFrom)
    if (effectiveFrom < today || effectiveFrom < earliest) {
      throw new RangeError('Schedule changes cannot rewrite past dates or precede the start')
    }
    if (weekly && weekday(effectiveFrom) !== 1)
      throw new RangeError('Weekly targets change on Mondays')

    const existing = await db.scheduleVersions.get({ activityId, effectiveFrom })
    const version: ScheduleVersion = {
      id: existing?.id ?? crypto.randomUUID(),
      activityId,
      effectiveFrom,
      schedule,
    }
    await db.scheduleVersions.put(version)
    await db.activities.update(activityId, { updatedAt: Date.now() })
    return version
  })
}

export function setOccurrenceException(
  activityId: string,
  date: LocalDate,
  change: OccurrenceChange,
) {
  return db.transaction('rw', db.activities, db.occurrenceExceptions, async () => {
    parseLocalDate(date)
    const activity = await requireActivity(activityId)
    if (!isMandatory(activity) || !isActiveOn(activity, date)) {
      throw new Error('Exceptions require an active daily or scheduled activity')
    }
    const existing = await db.occurrenceExceptions.get({ activityId, date })
    const exception: OccurrenceException = {
      ...validateChange(change),
      id: existing?.id ?? crypto.randomUUID(),
      activityId,
      date,
    }
    await db.occurrenceExceptions.put(exception)
    return exception
  })
}

export function removeOccurrenceException(activityId: string, date: LocalDate) {
  return db.transaction('rw', db.activities, db.occurrenceExceptions, async () => {
    parseLocalDate(date)
    await requireActivity(activityId)
    await db.occurrenceExceptions.where('[activityId+date]').equals([activityId, date]).delete()
  })
}
