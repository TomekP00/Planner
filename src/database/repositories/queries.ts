import { calendarIndicators } from '../../domain/activities/calendar'
import { isActiveOn } from '../../domain/activities/scheduling'
import { dayView } from '../../domain/activities/dayView'
import type { ActivityHistory, ScheduleVersion } from '../../domain/activities/models'
import { localDateKey, weekEnd, weekStart, type LocalDate } from '../../utils/localDate'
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

async function readRange(
  first: LocalDate,
  last: LocalDate,
  through: LocalDate,
  selectedDate?: LocalDate,
) {
  const activities = await db.activities.orderBy('sortOrder').toArray()
  const histories = new Map<string, ActivityHistory>(
    activities.map((activity) => [
      activity.id,
      { activity, versions: [], exceptions: [], completions: [], relapses: [] },
    ]),
  )
  const versions = await db.scheduleVersions.toArray()
  const exceptions = await db.occurrenceExceptions
    .where('date')
    .between(selectedDate ?? first, selectedDate ?? last, true, true)
    .toArray()
  const completions = await db.completions
    .where('date')
    .between(first, through, true, true)
    .toArray()
  const relapses = selectedDate
    ? await db.relapses
        .where('date')
        .belowOrEqual(selectedDate < through ? selectedDate : through)
        .toArray()
    : await db.relapses.where('date').between(first, through, true, true).toArray()

  // Keep the last version at the start of the period and every change inside it.
  // Earlier versions cannot affect any occurrence in the visible weeks.
  const baseline = new Map<string, ScheduleVersion>()
  for (const row of versions) {
    if (row.effectiveFrom > last) continue
    if (row.effectiveFrom > first) {
      histories.get(row.activityId)?.versions.push(row)
      continue
    }
    const previous = baseline.get(row.activityId)
    if (!previous || previous.effectiveFrom < row.effectiveFrom) baseline.set(row.activityId, row)
  }
  for (const [id, version] of baseline) histories.get(id)?.versions.push(version)
  for (const row of exceptions) histories.get(row.activityId)?.exceptions.push(row)
  for (const row of completions) histories.get(row.activityId)?.completions.push(row)
  for (const row of relapses) histories.get(row.activityId)?.relapses.push(row)

  // A run can begin before the grid. Seek to its latest reset via the compound
  // index instead of loading years of events for each visit to a month.
  if (!selectedDate && first <= through) {
    await Promise.all(
      activities.map(async (activity) => {
        if (
          activity.type !== 'abstinence' ||
          activity.startDate >= first ||
          (activity.archivedOn && activity.archivedOn <= first)
        )
          return
        const previous = await db.relapses
          .where('[activityId+date]')
          .between([activity.id, activity.startDate], [activity.id, first], true, false)
          .reverse()
          .filter((row) => isActiveOn(activity, row.date))
          .first()
        if (previous) histories.get(activity.id)?.relapses.push(previous)
      }),
    )
  }
  return [...histories.values()]
}

export function readDay(date: LocalDate, today = localDateKey(new Date())) {
  return db.transaction('r', tables, async () => {
    const end = weekEnd(date)
    // A time zone change can leave saved events ahead of the local clock.
    // Count this week's events through today even when inspecting an earlier day.
    const histories = await readRange(weekStart(date), end, end < today ? end : today, date)
    return dayView(histories, date, date < today ? date : today)
  })
}

export function readCalendarRange(first: LocalDate, last: LocalDate, today: LocalDate) {
  return db.transaction('r', tables, async () => {
    const histories = await readRange(first, last, last < today ? last : today)
    const indicators = calendarIndicators(histories, first, last, today)
    return { first, last, today, histories, indicators }
  })
}

// The earliest valid local date includes every schedule and reset needed for lifetime records.
// readRange only seeks earlier resets for activities that predate its lower bound.
export function readStatisticsHistory(today: LocalDate) {
  return db.transaction('r', tables, () => readRange('0001-01-01', today, today))
}
