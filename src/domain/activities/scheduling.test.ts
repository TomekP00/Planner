import { describe, expect, it } from 'vitest'
import { history, skip, version } from '../../test/history'
import { dayView } from './dayView'
import { dailyTasks, weeklyGoalsForWeek } from './progress'
import { activitiesForDate, isScheduledOn, occurrenceOn } from './scheduling'

describe('date-specific activity definitions', () => {
  it('includes the start date and stops at the archive date', () => {
    const plan = history({ type: 'daily', name: 'Read' })
    plan.activity.archivedOn = '2026-01-08'
    expect(isScheduledOn(plan, '2026-01-04')).toBe(false)
    expect(isScheduledOn(plan, '2026-01-05')).toBe(true)
    expect(isScheduledOn(plan, '2026-01-07')).toBe(true)
    expect(isScheduledOn(plan, '2026-01-08')).toBe(false)
    expect(isScheduledOn(plan, '2026-01-09')).toBe(false)
  })

  it('uses selected ISO weekdays, including Sunday', () => {
    const plan = history({ type: 'scheduled', name: 'Run', weekdays: [1, 7] })
    expect(isScheduledOn(plan, '2026-01-05')).toBe(true)
    expect(isScheduledOn(plan, '2026-01-06')).toBe(false)
    expect(isScheduledOn(plan, '2026-01-11')).toBe(true)
  })

  it('selects the most recent applicable schedule regardless of row order', () => {
    const plan = history({ type: 'daily', name: 'Read' })
    plan.versions = [
      version('2026-01-10', { type: 'daily' }),
      version('2026-01-06', { type: 'scheduled', weekdays: [3] }),
    ]
    expect(isScheduledOn(plan, '2026-01-05')).toBe(true)
    expect(isScheduledOn(plan, '2026-01-06')).toBe(false)
    expect(isScheduledOn(plan, '2026-01-07')).toBe(true)
    expect(isScheduledOn(plan, '2026-01-09')).toBe(false)
    expect(isScheduledOn(plan, '2026-01-10')).toBe(true)
  })

  it('overrides just one day or skips it without mutating the definition', () => {
    const plan = history({ type: 'scheduled', name: 'Run', weekdays: [1] })
    plan.exceptions = [
      skip('2026-01-05'),
      {
        id: 'b',
        activityId: 'a',
        kind: 'override',
        date: '2026-01-06',
        name: 'Walk',
        description: 'Outside',
      },
    ]
    expect(isScheduledOn(plan, '2026-01-05')).toBe(false)
    expect(occurrenceOn(plan, '2026-01-06')).toMatchObject({ name: 'Walk', description: 'Outside' })
    expect(occurrenceOn(plan, '2026-01-12')?.name).toBe('Run')
    expect(isScheduledOn(plan, '2026-01-13')).toBe(false)
    expect(plan.activity.name).toBe('Run')
  })

  it('respects past pauses when restoring an activity', () => {
    const plan = history({ type: 'daily', name: 'Read' })
    plan.activity.archivePeriods = [{ from: '2026-01-06', until: '2026-01-08' }]
    expect(isScheduledOn(plan, '2026-01-06')).toBe(false)
    expect(isScheduledOn(plan, '2026-01-07')).toBe(false)
    expect(isScheduledOn(plan, '2026-01-08')).toBe(true)
  })

  it('keeps a partial week visible only on the active dates in the day view', () => {
    const gym = history({ type: 'weeklyGoal', target: 4, name: 'Gym', startDate: '2026-01-07' })
    gym.activity.archivedOn = '2026-01-10'
    expect(weeklyGoalsForWeek([gym], '2026-01-05')).toHaveLength(1)
    expect(weeklyGoalsForWeek([gym], '2026-01-12')).toHaveLength(0)
    expect(dayView([gym], '2026-01-06').weeklyGoals).toHaveLength(0)
    expect(dayView([gym], '2026-01-07').weeklyGoals).toHaveLength(1)
    expect(dayView([gym], '2026-01-10').weeklyGoals).toHaveLength(0)
  })
})

describe('daily progress', () => {
  it('returns a defined zero state without mandatory tasks', () => {
    expect(dailyTasks([], '2026-01-06').progress).toEqual({
      mandatory: 0,
      completed: 0,
      remaining: 0,
      percentage: 0,
    })
  })

  it('counts only scheduled mandatory tasks and separates pending and completed rows', () => {
    const one = history({ type: 'daily', name: 'Read' }, ['2026-01-05'])
    const two = history({ type: 'scheduled', name: 'Run', weekdays: [1] }, [], 'b')
    const tasks = dailyTasks([one, two], '2026-01-05')
    expect(tasks.pending).toEqual([two.activity])
    expect(tasks.completed).toEqual([one.activity])
    expect(tasks.progress).toEqual({ mandatory: 2, completed: 1, remaining: 1, percentage: 50 })
    expect(dailyTasks([one, two], '2026-01-06').progress).toEqual({
      mandatory: 1,
      completed: 0,
      remaining: 1,
      percentage: 0,
    })
  })

  it('returns 100% despite skipped tasks, weekly goals and abstinence habits', () => {
    const skipped = history({ type: 'daily', name: 'Read' })
    skipped.exceptions = [skip('2026-01-05')]
    const done = history({ type: 'daily', name: 'Run' }, ['2026-01-05'], 'b')
    const gym = history({ type: 'weeklyGoal', name: 'Gym', target: 3 }, [], 'c')
    const habit = history({ type: 'abstinence', name: 'No sweets' }, [], 'd')
    const view = dayView([skipped, done, gym, habit], '2026-01-05')
    expect(view.skipped).toEqual([skipped.activity])
    expect(view.progress).toEqual({ mandatory: 1, completed: 1, remaining: 0, percentage: 100 })
    expect(view.weeklyGoals[0]?.progress.count).toBe(0)
    expect(view.abstinence[0]?.streak).toEqual({ current: 0, longest: 0 })
  })

  it('lists active habits in persistent order and leaves out archived habits', () => {
    const a = history({ type: 'abstinence', name: 'A' })
    const b = history({ type: 'abstinence', name: 'B' }, [], 'b')
    a.activity.sortOrder = 1
    b.activity.archivedOn = '2026-01-07'
    expect(activitiesForDate([a, b], '2026-01-06')).toEqual([b.activity, a.activity])
    expect(dayView([a, b], '2026-01-08').abstinence).toEqual([
      { activity: a.activity, relapsedOnDate: false, streak: { current: 3, longest: 3 } },
    ])
  })
})
