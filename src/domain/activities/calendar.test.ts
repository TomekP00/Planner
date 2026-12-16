import { describe, expect, it } from 'vitest'
import { history, skip, version } from '../../test/history'
import { calendarDay, calendarIndicators, completionStatus } from './calendar'
import { dailyProgress } from './progress'

const monday = '2026-01-05'
const tuesday = '2026-01-06'
const today = '2026-01-07'
const tomorrow = '2026-01-08'
const task = { name: 'Read', type: 'daily' } as const
const goal = { name: 'Gym', type: 'weeklyGoal', target: 2 } as const
const habit = { name: 'No sweets', type: 'abstinence' } as const

describe('calendar indicators', () => {
  it.each([
    [3, 3, monday, 'complete'],
    [2, 3, monday, 'half'],
    [1, 2, monday, 'half'],
    [1, 3, monday, 'partial'],
    [0, 2, monday, 'missed'],
    [0, 0, monday, 'neutral'],
    [0, 3, today, 'neutral'],
    [2, 3, today, 'half'],
    [0, 3, tomorrow, 'neutral'],
    [3, 3, tomorrow, 'neutral'],
  ] as const)('shows %i of %i on %s as %s', (done, total, date, status) => {
    expect(completionStatus(dailyProgress(total, done), date, today)).toBe(status)
  })

  it('matches selected day expectations across schedules, exceptions and inactive dates', () => {
    const plan = history(task, [monday, tuesday])
    plan.exceptions = [skip(tuesday)]
    plan.versions = [version(today, { type: 'scheduled', weekdays: [4] })]
    const plans = [plan, history(goal, [monday], 'b'), history(habit, [tuesday], 'c')]
    const days = calendarIndicators(plans, '2026-01-04', tomorrow, today)
    expect(days.get('2026-01-04')?.progress.mandatory).toBe(0)
    expect(days.get(monday)?.status).toBe('complete')
    expect(days.get(tuesday)?.status).toBe('neutral')
    expect(days.get(today)?.progress.mandatory).toBe(0)
    expect(days.get(tomorrow)?.progress.mandatory).toBe(1)
    for (const [date, value] of days)
      expect(value.progress).toEqual(calendarDay(plans, date, today).progress)
    expect(calendarDay(plans, tuesday, today).skipped).toHaveLength(1)
  })
})

describe('calendar history', () => {
  it('uses the whole week, caps the current week and identifies ineligible days', () => {
    const gym = history({ ...goal, startDate: tuesday }, [monday, tuesday, today, tomorrow])
    gym.activity.archivedOn = '2026-01-09'
    const current = calendarDay([gym], monday, today)
    expect(current.week).toBe('ongoing')
    expect(current.weeklyGoals[0]?.progress).toMatchObject({ count: 2, target: 2, achieved: true })
    expect(current.weeklyGoals[0]?.days.map((item) => item.done)).toEqual([
      false,
      true,
      true,
      false,
      false,
      false,
      false,
    ])
    expect(current.weeklyGoals[0]?.days.map((item) => item.active)).toEqual([
      false,
      true,
      true,
      true,
      false,
      false,
      false,
    ])
    const finished = calendarDay([gym], monday, '2026-01-12')
    expect(finished.week).toBe('finished')
    expect(finished.weeklyGoals[0]?.progress.count).toBe(3)
    expect(calendarDay([gym], '2026-01-12', today).weeklyGoals).toHaveLength(0)
  })

  it('distinguishes an ongoing unmet goal from a finished unmet week and a future plan', () => {
    const gym = history(goal, [monday])
    gym.versions = [version('2026-01-12', { type: 'weeklyGoal', target: 4 })]
    expect(calendarDay([gym], monday, today)).toMatchObject({
      week: 'ongoing',
      weeklyGoals: [{ progress: { target: 2, achieved: false } }],
    })
    expect(calendarDay([gym], monday, '2026-01-12')).toMatchObject({
      week: 'finished',
      weeklyGoals: [{ progress: { target: 2, achieved: false } }],
    })
    expect(calendarDay([gym], '2026-01-12', today)).toMatchObject({
      week: 'future',
      weeklyGoals: [{ progress: { target: 4, count: 0 } }],
    })
  })

  it('shows abstinence through the selected date and withholds future streaks', () => {
    const plans = [history(habit, [today])]
    expect(calendarDay(plans, tuesday, today).habits[0]).toMatchObject({
      current: 1,
      relapsedOnDate: false,
    })
    expect(calendarDay(plans, today, today).habits[0]).toMatchObject({
      current: 0,
      relapsedOnDate: true,
    })
    expect(calendarDay(plans, tomorrow, today).habits[0]?.current).toBeUndefined()
    expect(calendarDay(plans, '2026-01-03', today).beforeStart).toBe(true)
    expect(calendarDay([], today, today).empty).toBe(true)
  })
})
