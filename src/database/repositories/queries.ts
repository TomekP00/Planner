import { dayView } from '../../domain/activities/dayView'
import type { ActivityHistory } from '../../domain/activities/models'
import { weekEnd, weekStart, type LocalDate } from '../../utils/localDate'
import { db } from '../db'
import { requireActivity } from './activities'
import { completionHistory, readPlan, relapseHistory } from './history'

const tables = [
  db.activities,
  db.scheduleVersions,
  db.occurrenceExceptions,
  db.completions,
  db.relapses,
]

export function getActivityHistory(id: string): Promise<ActivityHistory> {
  return db.transaction('r', tables, async () => {
    const activity = await requireActivity(id)
    return {
      ...(await readPlan(activity)),
      completions: await completionHistory(id),
      relapses: await relapseHistory(id),
    }
  })
}

export function readDay(date: LocalDate) {
  return db.transaction('r', tables, async () => {
    const activities = await db.activities.orderBy('sortOrder').toArray()
    const histories = new Map<string, ActivityHistory>(
      activities.map((activity) => [
        activity.id,
        {
          activity,
          versions: [],
          exceptions: [],
          completions: [],
          relapses: [],
        },
      ]),
    )
    const versions = await db.scheduleVersions.toArray()
    const exceptions = await db.occurrenceExceptions.where('date').equals(date).toArray()
    const completions = await db.completions
      .where('date')
      .between(weekStart(date), weekEnd(date), true, true)
      .toArray()
    const relapses = await db.relapses.where('date').belowOrEqual(date).toArray()
    for (const row of versions) histories.get(row.activityId)?.versions.push(row)
    for (const row of exceptions) histories.get(row.activityId)?.exceptions.push(row)
    for (const row of completions) histories.get(row.activityId)?.completions.push(row)
    for (const row of relapses) histories.get(row.activityId)?.relapses.push(row)
    return dayView([...histories.values()], date)
  })
}
