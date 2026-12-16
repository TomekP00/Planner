import type { LocalDate } from '../../utils/localDate'
import type { Activity, ActivityHistory } from '../activities/models'
import {
  dailyProgress,
  mandatoryResults,
  relapseDates,
  weeklyResults,
  type Outcome,
  type WeeklyResult,
} from '../activities/progress'
import { isActiveOn, isMandatory } from '../activities/scheduling'
import {
  calculateStreak,
  positiveStreak,
  streakUnit,
  type Streak,
  type StreakUnit,
} from '../streaks/streaks'
import { periodRange, trendIntervals, type DateRange, type Period } from './periods'

export type RecordEntry = {
  activity: Activity
  unit: StreakUnit
  current: number | null
  longest: number
}

type Occurrence = { date: LocalDate; outcome: Outcome }
type Series<T> = { activity: Activity; results: T[]; record?: RecordEntry }
type Habit = { activity: Activity; dates: LocalDate[]; record: RecordEntry }
type Counts = { mandatory: number; completed: number; pending: number }

function emptyCounts(): Counts {
  return { mandatory: 0, completed: 0, pending: 0 }
}

function countOccurrence(counts: Counts, outcome: Outcome) {
  counts.mandatory++
  if (outcome === 'completed') counts.completed++
  if (outcome === 'pending') counts.pending++
}

function summary({ mandatory, completed, pending }: Counts) {
  const progress = dailyProgress(mandatory, completed)
  return {
    ...progress,
    pending,
    missed: progress.remaining - pending,
    rate: mandatory ? progress.percentage : null,
  }
}

export type Summary = ReturnType<typeof summary>
export type DailySummaries = ReadonlyMap<LocalDate, Summary>

// Generate each eligible result once per history update. A period change only
// needs the immutable daily totals and the ordered results for each activity.
export function statisticsHistory(histories: readonly ActivityHistory[], today: LocalDate) {
  const tasks: Series<Occurrence>[] = []
  const goals: Series<WeeklyResult>[] = []
  const habits: Habit[] = []
  const records: RecordEntry[] = []
  const counts = new Map<LocalDate, Counts>()
  let earliest = today
  let longestDaily: number | null = null

  function addRecord(activity: Activity, unit: RecordEntry['unit'], streak: Streak) {
    const current = isActiveOn(activity, today) ? streak.current : null
    const record = { activity, unit, current, longest: streak.longest }
    records.push(record)
    return record
  }

  for (const history of histories) {
    const { activity } = history
    if (activity.startDate > today) continue
    if (activity.startDate < earliest) earliest = activity.startDate

    if (isMandatory(activity)) {
      const results = [...mandatoryResults(history, today)]
      for (const { date, outcome } of results) {
        const day = counts.get(date) ?? emptyCounts()
        countOccurrence(day, outcome)
        counts.set(date, day)
      }
      const record = activity.trackStreak
        ? addRecord(activity, streakUnit(history, today), positiveStreak(results))
        : undefined
      if (record?.unit === 'days') longestDaily = Math.max(longestDaily ?? 0, record.longest)
      tasks.push({ activity, results, record })
    } else if (activity.type === 'weeklyGoal') {
      const results = [...weeklyResults(history, today)]
      const record = activity.trackStreak
        ? addRecord(activity, 'weeks', positiveStreak(results))
        : undefined
      goals.push({ activity, results, record })
    } else {
      const record = addRecord(activity, 'days', calculateStreak(history, today))
      habits.push({ activity, record, dates: relapseDates(history, today) })
    }
  }

  const days = new Map<LocalDate, Summary>()
  // Activities start on different dates. Keep one chronological index so that
  // a trend can consume its intervals in a single pass, including sparse years.
  for (const date of [...counts.keys()].sort()) days.set(date, summary(counts.get(date)!))
  return {
    today,
    earliest,
    days,
    tasks,
    goals,
    habits,
    records,
    longestDaily,
    empty: !histories.length,
  }
}

export type StatisticsHistory = ReturnType<typeof statisticsHistory>

function addCounts(total: Counts, day: Counts) {
  total.mandatory += day.mandatory
  total.completed += day.completed
  total.pending += day.pending
}

function completionStatistics(history: StatisticsHistory, period: Period, range: DateRange) {
  const { unit, intervals } = trendIntervals(period, range)
  const totals = emptyCounts()
  const buckets = intervals.map(emptyCounts)
  let index = 0
  for (const [date, day] of history.days) {
    if (date < range.first) continue
    if (date > range.last) break
    while (date > intervals[index]!.last) index++
    addCounts(buckets[index]!, day)
    addCounts(totals, day)
  }
  const bars = intervals.map((interval, i) => ({ ...interval, ...summary(buckets[i]!) }))
  return { overall: summary(totals), trend: { unit, bars } }
}

function individualStatistics(tasks: Series<Occurrence>[], { first, last }: DateRange) {
  return tasks.flatMap(({ activity, results, record }) => {
    const counts = emptyCounts()
    const recent: Occurrence[] = []
    for (let index = results.length - 1; index >= 0; index--) {
      const result = results[index]!
      if (result.date < first) break
      if (result.date > last) continue
      countOccurrence(counts, result.outcome)
      if (recent.length < 7) recent.push(result)
    }
    return counts.mandatory ? [{ activity, record, recent, ...summary(counts) }] : []
  })
}

function weeklyStatistics(history: StatisticsHistory, range: DateRange, all: boolean) {
  let achieved = 0
  let evaluated = 0
  const goals = history.goals.flatMap(({ activity, record, results }) => {
    // All time also includes a credited partial first week before the first start date.
    const weeks = results.filter(
      (week) => (all || week.monday >= range.first) && week.monday <= range.last,
    )
    const latest = results.at(-1)
    const current =
      range.last === history.today &&
      latest &&
      latest.sunday >= history.today &&
      isActiveOn(activity, history.today)
        ? latest
        : undefined
    if (!weeks.length && !current) return []
    const successes = weeks.filter((week) => week.achieved).length
    const total = successes + weeks.filter((week) => week.outcome === 'missed').length
    achieved += successes
    evaluated += total
    const rate = total ? dailyProgress(total, successes).percentage : null
    return [{ activity, record, achieved: successes, evaluated: total, rate, current }]
  })
  return { goals, achieved, evaluated }
}

function abstinenceStatistics(habits: Habit[], { first, last }: DateRange) {
  return habits.map(({ activity, record, dates }) => ({
    activity,
    record,
    latest: dates.at(-1),
    relapses: dates.filter((date) => date >= first && date <= last).length,
  }))
}

export function periodStatistics(history: StatisticsHistory, period: Period, anchor: LocalDate) {
  const range = periodRange(period, anchor, history.today, history.earliest)
  return {
    range,
    ...completionStatistics(history, period, range),
    tasks: individualStatistics(history.tasks, range),
    weekly: weeklyStatistics(history, range, period === 'all'),
    habits: abstinenceStatistics(history.habits, range),
  }
}

export type PeriodStatistics = ReturnType<typeof periodStatistics>
