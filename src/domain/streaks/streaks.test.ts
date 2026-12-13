// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { history, skip, version } from '../../test/history'
import { weeklyProgress } from '../activities/progress'
import { calculateStreak } from './streaks'

beforeAll(() => vi.stubEnv('TZ', 'Europe/Warsaw'))
afterAll(() => vi.unstubAllEnvs())

const daily = { type: 'daily', name: 'Read', trackStreak: true } as const
const scheduled = {
  type: 'scheduled',
  name: 'Run',
  weekdays: [1, 3, 5],
  trackStreak: true,
} as const
const gym = { type: 'weeklyGoal', name: 'Gym', target: 2, trackStreak: true } as const
const habit = { type: 'abstinence', name: 'No sweets' } as const
const zero = { current: 0, longest: 0 }

describe('mandatory streaks', () => {
  it('handles empty history, pre-start references and disabled tracking', () => {
    expect(calculateStreak(history(daily), '2026-01-05')).toEqual(zero)
    expect(calculateStreak(history(daily, ['2026-01-05']), '2026-01-04')).toEqual(zero)
    expect(
      calculateStreak(history({ ...daily, trackStreak: false }, ['2026-01-05']), '2026-01-05'),
    ).toEqual(zero)
    expect(
      calculateStreak(
        history({ ...scheduled, trackStreak: undefined }, ['2026-01-05']),
        '2026-01-05',
      ),
    ).toEqual(zero)
  })

  it('preserves a streak until the day ends and extends it when completed', () => {
    const plan = history(daily, ['2026-01-05', '2026-01-06', '2026-01-07'])
    expect(calculateStreak(plan, '2026-01-06')).toEqual({ current: 2, longest: 2 })
    expect(calculateStreak(plan, '2026-01-07')).toEqual({ current: 3, longest: 3 })
    expect(calculateStreak(plan, '2026-01-08')).toEqual({ current: 3, longest: 3 })
    expect(calculateStreak(plan, '2026-01-09')).toEqual({ current: 0, longest: 3 })
  })

  it('recomputes both metrics after a historical correction', () => {
    const plan = history(daily, ['2026-01-05', '2026-01-06', '2026-01-07', '2026-01-08'])
    expect(calculateStreak(plan, '2026-01-08')).toEqual({ current: 4, longest: 4 })
    plan.completions.splice(2, 1)
    expect(calculateStreak(plan, '2026-01-08')).toEqual({ current: 1, longest: 2 })
  })

  it('ignores skipped occurrences without credit, even when a record remains', () => {
    const plan = history(daily, ['2026-01-05', '2026-01-06', '2026-01-08'])
    plan.exceptions = [skip('2026-01-06'), skip('2026-01-07')]
    expect(calculateStreak(plan, '2026-01-08')).toEqual({ current: 2, longest: 2 })
  })

  it('does not count or penalize days during an archive gap', () => {
    const plan = history(daily, ['2026-01-05', '2026-01-08'])
    plan.activity.archivePeriods = [{ from: '2026-01-06', until: '2026-01-08' }]
    plan.activity.archivedOn = '2026-01-09'
    expect(calculateStreak(plan, '2026-02-01')).toEqual({ current: 2, longest: 2 })
  })

  it('counts completed scheduled occurrences across unscheduled days and weekends', () => {
    const plan = history(scheduled, ['2026-01-05', '2026-01-07', '2026-01-09'])
    expect(calculateStreak(plan, '2026-01-11')).toEqual({ current: 3, longest: 3 })
    expect(calculateStreak(plan, '2026-01-12')).toEqual({ current: 3, longest: 3 })
    expect(calculateStreak(plan, '2026-01-13')).toEqual({ current: 0, longest: 3 })
  })

  it('ignores skipped scheduled dates but breaks on a missed one', () => {
    const plan = history(scheduled, ['2026-01-05', '2026-01-09'])
    expect(calculateStreak(plan, '2026-01-09')).toEqual({ current: 1, longest: 1 })
    plan.exceptions = [skip('2026-01-07')]
    expect(calculateStreak(plan, '2026-01-09')).toEqual({ current: 2, longest: 2 })
  })

  it('uses the applicable schedule for each occurrence', () => {
    const plan = history(scheduled, ['2026-01-05', '2026-01-07', '2026-01-08', '2026-01-13'])
    plan.versions = [version('2026-01-08', { type: 'scheduled', weekdays: [2, 4] })]
    expect(calculateStreak(plan, '2026-01-13')).toEqual({ current: 4, longest: 4 })
    plan.versions.push(version('2026-01-14', { type: 'daily' }))
    expect(calculateStreak(plan, '2026-01-15')).toEqual({ current: 0, longest: 4 })
  })
})

describe('weekly progress and streaks', () => {
  it('counts distinct dates, respects both boundaries and allows extra completions', () => {
    const plan = history({ ...gym, startDate: '2026-01-01' }, [
      '2026-01-04',
      '2026-01-05',
      '2026-01-07',
      '2026-01-07',
      '2026-01-11',
      '2026-01-12',
    ])
    expect(weeklyProgress(plan, '2026-01-06')).toEqual({
      monday: '2026-01-05',
      sunday: '2026-01-11',
      count: 3,
      target: 2,
      achieved: true,
    })
    expect(weeklyProgress(plan, '2026-01-12')).toMatchObject({ count: 1, achieved: false })
    expect(weeklyProgress(plan, '2026-01-19')).toMatchObject({ count: 0, achieved: false })
  })

  it('does not use later completions for an earlier streak reference', () => {
    const plan = history(gym, ['2026-01-05', '2026-01-07', '2026-01-12', '2026-01-13'])
    expect(calculateStreak(plan, '2026-01-06')).toEqual(zero)
    expect(calculateStreak(plan, '2026-01-12')).toEqual({ current: 1, longest: 1 })
    expect(calculateStreak(plan, '2026-01-13')).toEqual({ current: 2, longest: 2 })
  })

  it('interrupts only after the unmet week closes and preserves the longest run', () => {
    const plan = history(gym, [
      '2026-01-05',
      '2026-01-07',
      '2026-01-12',
      '2026-01-13',
      '2026-01-20',
      '2026-01-26',
      '2026-01-27',
    ])
    expect(calculateStreak(plan, '2026-01-25')).toEqual({ current: 2, longest: 2 })
    expect(calculateStreak(plan, '2026-01-26')).toEqual({ current: 0, longest: 2 })
    expect(calculateStreak(plan, '2026-01-27')).toEqual({ current: 1, longest: 2 })
  })

  it('can count an achieved partial first week', () => {
    const plan = history({ ...gym, startDate: '2026-01-10' }, [
      '2026-01-10',
      '2026-01-11',
      '2026-01-12',
      '2026-01-13',
    ])
    expect(calculateStreak(plan, '2026-01-13')).toEqual({ current: 2, longest: 2 })
    plan.completions.shift()
    expect(calculateStreak(plan, '2026-01-13')).toEqual({ current: 1, longest: 1 })
  })

  it('uses historical targets for both progress and streaks', () => {
    const plan = history(gym, ['2026-01-05', '2026-01-06', '2026-01-12', '2026-01-13'])
    plan.versions = [version('2026-01-12', { type: 'weeklyGoal', target: 3 })]
    expect(weeklyProgress(plan, '2026-01-11')).toMatchObject({ target: 2, achieved: true })
    expect(weeklyProgress(plan, '2026-01-12')).toMatchObject({ target: 3, achieved: false })
    expect(calculateStreak(plan, '2026-01-14')).toEqual({ current: 1, longest: 1 })
    expect(calculateStreak(plan, '2026-01-19')).toEqual({ current: 0, longest: 1 })
  })

  it('excludes weeks entirely outside the active period', () => {
    const plan = history(gym, ['2026-01-05', '2026-01-06', '2026-01-19', '2026-01-20'])
    plan.activity.archivePeriods = [{ from: '2026-01-12', until: '2026-01-19' }]
    expect(weeklyProgress(plan, '2026-01-12')).toBeUndefined()
    expect(calculateStreak(plan, '2026-01-20')).toEqual({ current: 2, longest: 2 })
  })

  it('supports disabling weekly streaks independently of progress', () => {
    const plan = history({ ...gym, trackStreak: false }, ['2026-01-05', '2026-01-06'])
    expect(weeklyProgress(plan, '2026-01-06')?.achieved).toBe(true)
    expect(calculateStreak(plan, '2026-01-06')).toEqual(zero)
  })
})

describe('abstinence', () => {
  it('counts elapsed days starting from zero', () => {
    const plan = history(habit)
    expect(calculateStreak(plan, '2026-01-04')).toEqual(zero)
    expect(calculateStreak(plan, '2026-01-05')).toEqual(zero)
    expect(calculateStreak(plan, '2026-01-08')).toEqual({ current: 3, longest: 3 })
  })

  it('resets on a relapse and handles unordered history and future records', () => {
    const plan = history(habit, ['2026-01-13', '2026-01-10', '2026-01-31'])
    expect(calculateStreak(plan, '2026-01-10')).toEqual({ current: 0, longest: 5 })
    expect(calculateStreak(plan, '2026-01-15')).toEqual({ current: 2, longest: 5 })
    expect(calculateStreak(plan, '2026-01-23')).toEqual({ current: 10, longest: 10 })
    expect(plan.relapses[0]?.date).toBe('2026-01-13')
  })

  it('recomputes after an incorrect relapse is removed', () => {
    const plan = history(habit, ['2026-01-07', '2026-01-10'])
    plan.relapses.pop()
    expect(calculateStreak(plan, '2026-01-12')).toEqual({ current: 5, longest: 5 })
  })

  it('excludes inactive days from elapsed time', () => {
    const plan = history(habit)
    plan.activity.archivePeriods = [{ from: '2026-01-08', until: '2026-01-10' }]
    plan.activity.archivedOn = '2026-01-12'
    expect(calculateStreak(plan, '2026-01-30')).toEqual({ current: 5, longest: 5 })
  })

  it('counts through both Warsaw time changes without relying on elapsed hours', () => {
    const spring = history({ ...habit, startDate: '2026-03-28' }, ['2026-03-29'])
    const autumn = history({ ...habit, startDate: '2026-10-24' }, ['2026-10-25'])
    expect(calculateStreak(spring, '2026-03-30')).toEqual({ current: 1, longest: 1 })
    expect(calculateStreak(autumn, '2026-10-26')).toEqual({ current: 1, longest: 1 })
  })
})
