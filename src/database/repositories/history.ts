import type { Activity, ActivityPlan, Completion, Relapse } from '../../domain/activities/models'
import { isActiveOn, isScheduledOn } from '../../domain/activities/scheduling'
import { localDateKey, parseLocalDate, type LocalDate } from '../../utils/localDate'
import { db } from '../db'
import { requireActivity } from './activities'

export async function readPlan(activity: Activity): Promise<ActivityPlan> {
  const versions = await db.scheduleVersions
    .where('activityId')
    .equals(activity.id)
    .sortBy('effectiveFrom')
  const exceptions = await db.occurrenceExceptions
    .where('activityId')
    .equals(activity.id)
    .sortBy('date')
  return { activity, versions, exceptions }
}

type EventKind = 'completion' | 'relapse'

// Serialize the read and write, including for two tabs toggling the same day.
async function changeEvent(
  kind: EventKind,
  activityId: string,
  date: LocalDate,
  action: 'add' | 'remove' | 'toggle',
) {
  parseLocalDate(date)
  if (date > localDateKey(new Date())) throw new RangeError('Future events are not allowed')
  const events = kind === 'completion' ? db.completions : db.relapses
  return db.transaction(
    'rw',
    [db.activities, events, db.scheduleVersions, db.occurrenceExceptions],
    async () => {
      const activity = await requireActivity(activityId)
      if ((kind === 'relapse') !== (activity.type === 'abstinence')) {
        throw new Error('Event does not match the activity type')
      }
      if (date < activity.startDate) throw new RangeError('Date precedes the activity start')

      const existing = await events.get({ activityId, date })
      if (action === 'remove' || (action === 'toggle' && existing)) {
        if (existing) await events.delete(existing.id)
        return undefined
      }
      if (existing) return existing

      if (!isActiveOn(activity, date)) throw new Error('Activity is archived on this date')
      if (kind === 'completion' && !isScheduledOn(await readPlan(activity), date)) {
        throw new Error('Activity is not scheduled on this date')
      }
      const event = { id: crypto.randomUUID(), activityId, date, createdAt: Date.now() }
      await events.add(event)
      return event
    },
  )
}

export async function markCompleted(activityId: string, date: LocalDate): Promise<Completion> {
  return (await changeEvent('completion', activityId, date, 'add'))!
}

export async function removeCompletion(activityId: string, date: LocalDate) {
  await changeEvent('completion', activityId, date, 'remove')
}

export async function toggleCompletion(activityId: string, date: LocalDate) {
  return Boolean(await changeEvent('completion', activityId, date, 'toggle'))
}

export async function isCompleted(activityId: string, date: LocalDate) {
  parseLocalDate(date)
  return Boolean(await db.completions.get({ activityId, date }))
}

export function completionHistory(activityId: string) {
  return db.completions.where('activityId').equals(activityId).sortBy('date')
}

export async function registerRelapse(activityId: string, date: LocalDate): Promise<Relapse> {
  return (await changeEvent('relapse', activityId, date, 'add'))!
}

export async function removeRelapse(activityId: string, date: LocalDate) {
  await changeEvent('relapse', activityId, date, 'remove')
}

export function relapseHistory(activityId: string) {
  return db.relapses.where('activityId').equals(activityId).sortBy('date')
}
