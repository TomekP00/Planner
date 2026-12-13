import type { Activity, ActivityMetadata, NewActivity } from '../../domain/activities/models'
import { activityMetadata, validateSchedule } from '../../domain/activities/validation'
import { localDateKey, parseLocalDate } from '../../utils/localDate'
import { db } from '../db'

export function getActivity(id: string) {
  return db.activities.get(id)
}

export async function requireActivity(id: string) {
  const activity = await getActivity(id)
  if (!activity) throw new Error('Activity not found')
  return activity
}

export function listActiveActivities() {
  return db.activities
    .orderBy('sortOrder')
    .filter((activity) => !activity.archivedOn)
    .toArray()
}

export function listArchivedActivities() {
  return db.activities.where('archivedOn').above('').sortBy('sortOrder')
}

async function validateMetadata(
  input: ActivityMetadata & { trackStreak?: boolean },
  type: Activity['type'],
) {
  const metadata = activityMetadata(input)
  if (metadata.categoryId && !(await db.categories.get(metadata.categoryId))) {
    throw new Error('Category not found')
  }
  if (
    input.trackStreak !== undefined &&
    (type === 'abstinence' || typeof input.trackStreak !== 'boolean')
  ) {
    throw new Error('Streak tracking applies only to positive activities')
  }
  return metadata
}

export async function createActivity(input: NewActivity): Promise<Activity> {
  const schedule = validateSchedule(input)
  const startDate = input.startDate === undefined ? localDateKey(new Date()) : input.startDate
  parseLocalDate(startDate)

  return db.transaction('rw', db.activities, db.categories, async () => {
    const metadata = await validateMetadata(input, schedule.type)
    const last = await db.activities.orderBy('sortOrder').last()
    const now = Date.now()
    const data = {
      ...metadata,
      id: crypto.randomUUID(),
      startDate,
      sortOrder: (last?.sortOrder ?? -1) + 1,
      createdAt: now,
      updatedAt: now,
    }
    const activity: Activity =
      schedule.type === 'abstinence'
        ? { ...data, ...schedule }
        : { ...data, ...schedule, trackStreak: input.trackStreak }
    await db.activities.add(activity)
    return activity
  })
}

export function updateActivityMetadata(
  id: string,
  patch: Partial<ActivityMetadata> & { trackStreak?: boolean },
) {
  return db.transaction('rw', db.activities, db.categories, async () => {
    const activity = await requireActivity(id)
    const input = { ...activity, ...patch }
    const metadata = await validateMetadata(input, activity.type)
    const updated = { ...activity, ...metadata, updatedAt: Date.now() }
    if (updated.type !== 'abstinence') updated.trackStreak = input.trackStreak
    await db.activities.put(updated)
    return updated
  })
}

export function archiveActivity(id: string) {
  return db.transaction('rw', db.activities, async () => {
    const activity = await requireActivity(id)
    if (activity.archivedOn) return
    await db.activities.update(id, { archivedOn: localDateKey(new Date()), updatedAt: Date.now() })
  })
}

export function restoreActivity(id: string) {
  return db.transaction('rw', db.activities, async () => {
    const activity = await requireActivity(id)
    const from = activity.archivedOn
    if (!from) return
    const until = localDateKey(new Date())
    if (until < from) throw new RangeError('Cannot restore before the archive date')
    const periods = activity.archivePeriods ?? []
    if (from < until) periods.push({ from, until })
    await db.activities.update(id, {
      archivedOn: undefined,
      archivePeriods: periods,
      updatedAt: Date.now(),
    })
  })
}

// Reuse the selected activities' slots so reordering one list leaves other lists in place.
export function updateActivityOrder(ids: readonly string[]) {
  return db.transaction('rw', db.activities, async () => {
    if (new Set(ids).size !== ids.length) throw new Error('Duplicate activity ID')
    const rows = await db.activities.bulkGet([...ids])
    const slots = rows
      .map((row) => {
        if (!row) throw new Error('Activity not found')
        return row.sortOrder
      })
      .sort((a, b) => a - b)
    const updatedAt = Date.now()
    await db.activities.bulkUpdate(
      ids.map((key, index) => ({
        key,
        changes: { sortOrder: slots[index]!, updatedAt },
      })),
    )
  })
}

export function permanentlyDeleteActivity(id: string) {
  const related = [db.completions, db.relapses, db.scheduleVersions, db.occurrenceExceptions]
  return db.transaction('rw', [db.activities, ...related], async () => {
    await requireActivity(id)
    for (const table of related) {
      await table.where('activityId').equals(id).delete()
    }
    await db.activities.delete(id)
  })
}
