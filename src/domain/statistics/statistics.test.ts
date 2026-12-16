import { describe, expect, it } from 'vitest'
import { history, skip, version } from '../../test/history'
import { localDates, type LocalDate } from '../../utils/localDate'
import { heatmap, intensity } from './heatmap'
import { periodStatistics, statisticsHistory } from './statistics'

const monday = '2026-01-05'
const tuesday = '2026-01-06'
const wednesday = '2026-01-07'
const thursday = '2026-01-08'
const friday = '2026-01-09'
const daily = { name: 'Read', type: 'daily', trackStreak: true } as const
const scheduled = { name: 'Run', type: 'scheduled', weekdays: [1, 3], trackStreak: true } as const
const weekly = { name: 'Gym', type: 'weeklyGoal', target: 2, trackStreak: true } as const
const habit = { name: 'No sweets', type: 'abstinence' } as const

describe('mandatory performance', () => {
  it('keeps leap days and weekly results consistent across a five-year history', () => {
    const startDate = '2021-01-01'
    const end = '2025-12-31'
    const dates = [...localDates(startDate, end)]
    // 1,826 days from Friday to Wednesday, with 261 Mondays and 261 Wednesdays.
    expect(dates).toHaveLength(1826)
    const source = statisticsHistory(
      [
        history({ ...daily, startDate }, dates),
        history(
          { ...scheduled, startDate },
          dates.filter((_, i) => i % 7 === 3),
          'b',
        ),
        history(
          { ...weekly, startDate },
          dates.filter((_, i) => i % 7 === 3 || i % 7 === 5),
          'c',
        ),
        history({ ...habit, startDate }, ['2024-02-29'], 'd'),
      ],
      end,
    )
    const stats = periodStatistics(source, 'all', end)
    expect(stats.trend.unit).toBe('year')
    expect(stats.trend.bars.map(({ mandatory }) => mandatory)).toEqual([469, 469, 469, 471, 470])
    expect(stats.overall).toMatchObject({
      mandatory: 2348,
      completed: 2087,
      pending: 1,
      missed: 260,
      rate: 89,
    })
    expect(stats.weekly).toMatchObject({ achieved: 261, evaluated: 261 })
    expect(source.longestDaily).toBe(1826)
    expect(stats.habits[0]?.record.current).toBe(671)
  })

  it('weights actual occurrences, separates pending tasks, and ignores future, optional and pre-start events', () => {
    const source = statisticsHistory(
      [
        history(daily, [monday, wednesday, thursday]),
        history(scheduled, [monday, tuesday], 'b'),
        history({ ...daily, startDate: tuesday }, [monday], 'c'),
        history(weekly, [monday, tuesday], 'd'),
        history(habit, [tuesday], 'e'),
      ],
      wednesday,
    )
    const stats = periodStatistics(source, 'week', wednesday)
    expect(stats.trend.bars.map(({ rate }) => rate)).toEqual([100, 0, 33])
    // 2/2 on Monday, 0/2 on Tuesday and 1/3 on Wednesday. Averaging the three rates gives 44%.
    expect(stats.overall).toMatchObject({
      mandatory: 7,
      completed: 3,
      missed: 2,
      pending: 2,
      rate: 43,
    })
    expect(stats.tasks.map(({ completed, mandatory }) => [completed, mandatory])).toEqual([
      [2, 3],
      [1, 2],
      [0, 2],
    ])
    expect(stats.tasks[0]?.recent).toEqual([
      { date: wednesday, outcome: 'completed' },
      { date: tuesday, outcome: 'missed' },
      { date: monday, outcome: 'completed' },
    ])
    expect(source.days.has(thursday)).toBe(false)
    expect(periodStatistics(source, 'month', wednesday).trend.bars.map((bar) => bar.rate)).toEqual([
      null,
      43,
    ])
    expect(periodStatistics(source, 'year', wednesday).trend.bars[0]?.rate).toBe(43)
  })

  it('has a defined empty state and distinguishes a missed period from an empty one', () => {
    const source = statisticsHistory(
      [history(daily), history({ ...daily, startDate: '2027-01-01' }, [], 'b')],
      tuesday,
    )
    const before = periodStatistics(source, 'month', '2025-12-01')
    expect(before.tasks).toEqual([])
    expect(before.overall).toMatchObject({ rate: null, mandatory: 0, pending: 0, missed: 0 })
    expect(before.trend.bars.every((bar) => bar.rate === null)).toBe(true)
    expect(periodStatistics(source, 'all', tuesday).overall).toMatchObject({
      rate: 0,
      mandatory: 2,
      missed: 1,
      pending: 1,
    })
    expect(statisticsHistory([], monday).empty).toBe(true)
    const goals = statisticsHistory([history(weekly), history(habit, [], 'b')], tuesday)
    expect(periodStatistics(goals, 'all', tuesday).overall.rate).toBeNull()
  })

  it('keeps schedule versions, skips, one-day overrides and inactive gaps aligned with streaks', () => {
    const plan = history(daily, [monday, tuesday, wednesday, thursday, friday, '2026-01-12'])
    plan.versions = [version(wednesday, { type: 'scheduled', weekdays: [3, 5] })]
    plan.exceptions = [skip(tuesday), { ...skip(thursday), kind: 'override' }]
    plan.activity.archivePeriods = [{ from: wednesday, until: thursday }]
    plan.activity.archivedOn = '2026-01-10'
    const source = statisticsHistory([plan], '2026-01-20')
    const stats = periodStatistics(source, 'all', monday)
    expect([...source.days.keys()]).toEqual([monday, thursday, friday])
    expect(stats.overall).toMatchObject({ rate: 100, completed: 3, mandatory: 3 })
    expect(stats.tasks[0]?.record).toMatchObject({ unit: 'occurrences', longest: 3, current: null })
    expect(source.longestDaily).toBeNull()
    plan.activity.archivedOn = undefined
    plan.exceptions = []
    expect(
      periodStatistics(statisticsHistory([plan], friday), 'all', friday).tasks[0],
    ).toMatchObject({ completed: 3, mandatory: 3 })
  })

  it('clips partial weeks to the selected month even with adjacent completed days', () => {
    const plan = history({ ...daily, startDate: '2026-01-31' }, [
      '2026-01-31',
      '2026-02-01',
      '2026-02-28',
      '2026-03-01',
    ])
    const stats = periodStatistics(statisticsHistory([plan], '2026-03-02'), 'month', '2026-02-01')
    expect(stats.overall).toMatchObject({ completed: 2, mandatory: 28, rate: 7 })
    expect(stats.trend.bars[0]).toMatchObject({ completed: 1, mandatory: 1, rate: 100 })
    expect(stats.trend.bars.at(-1)).toMatchObject({ completed: 1, mandatory: 6, rate: 17 })
    expect(stats.tasks[0]?.recent).toHaveLength(7)
  })
})

it('groups sparse history chronologically regardless of saved activity order', () => {
  const later = history({ ...daily, startDate: '2026-03-01' }, ['2026-03-01'])
  const earlier = history(daily, [monday], 'b')
  earlier.activity.archivedOn = wednesday
  const source = statisticsHistory([later, earlier], '2026-03-02')
  const stats = periodStatistics(source, 'all', source.today)
  expect(stats.trend.bars.map(({ rate }) => rate)).toEqual([50, null, 50])
  expect(stats.tasks.map(({ activity }) => activity.id)).toEqual(['a', 'b'])
  expect(stats.overall).toMatchObject({ completed: 2, mandatory: 4, pending: 1, missed: 1 })
})

describe('weekly goals', () => {
  it('uses past targets, excludes a fully archived week and evaluates an ongoing week only after success', () => {
    const plan = history(weekly, [
      monday,
      tuesday,
      wednesday,
      '2026-01-12',
      '2026-01-13',
      '2026-01-26',
      '2026-01-27',
      '2026-01-28',
      '2026-01-29',
    ])
    plan.versions = [version('2026-01-12', { type: 'weeklyGoal', target: 3 })]
    plan.activity.archivePeriods = [{ from: '2026-01-19', until: '2026-01-26' }]
    function result(today: LocalDate) {
      return periodStatistics(statisticsHistory([plan], today), 'month', today).weekly
    }
    expect(result('2026-01-27')).toMatchObject({
      achieved: 1,
      evaluated: 2,
      goals: [{ rate: 50, current: { count: 2, target: 3 }, record: { current: 0, longest: 1 } }],
    })
    expect(result('2026-01-28')).toMatchObject({
      achieved: 2,
      evaluated: 3,
      goals: [{ rate: 67, current: { count: 3, target: 3 } }],
    })
    expect(result('2026-01-29').goals[0]?.current).toMatchObject({
      achieved: true,
      count: 4,
      target: 3,
    })
    expect(result('2026-01-29').goals[0]?.record).toMatchObject({
      unit: 'weeks',
      current: 1,
      longest: 1,
    })
  })

  it('credits a partial first week, leaves an incomplete one unevaluated, and attributes the week to Monday', () => {
    const plan = history({ ...weekly, startDate: '2026-01-01' }, ['2026-01-01', '2026-01-02'])
    const today = '2026-01-03'
    const source = statisticsHistory([plan], today)
    expect(periodStatistics(source, 'month', '2025-12-15').weekly).toMatchObject({
      achieved: 1,
      evaluated: 1,
    })
    expect(periodStatistics(source, 'month', today).weekly.goals[0]).toMatchObject({
      achieved: 0,
      evaluated: 0,
      rate: null,
      current: { count: 2 },
    })
    expect(periodStatistics(source, 'all', today).weekly).toMatchObject({
      achieved: 1,
      evaluated: 1,
    })
    plan.completions.pop()
    const incomplete = periodStatistics(statisticsHistory([plan], monday), 'all', monday)
    expect(incomplete.weekly.goals[0]).toMatchObject({ rate: null, achieved: 0, evaluated: 0 })
  })
})

it('preserves lifetime units, records and most recent valid reset across periods', () => {
  const plan = history(habit, [tuesday, '2026-01-29', '2026-02-02', '2026-02-07'], 'h')
  plan.activity.archivePeriods = [{ from: '2026-01-28', until: '2026-01-31' }]
  const source = statisticsHistory(
    [
      history(daily, [monday, tuesday]),
      history(scheduled, [monday, wednesday, '2026-01-12'], 'b'),
      history(weekly, [monday, tuesday], 'c'),
      plan,
      history({ ...daily, trackStreak: false }, [], 'd'),
    ],
    '2026-02-05',
  )
  expect(source.records.map(({ unit, longest, current }) => [unit, longest, current])).toEqual([
    ['days', 2, 0],
    ['occurrences', 3, 0],
    ['weeks', 1, 0],
    ['days', 24, 3],
  ])
  expect(source.longestDaily).toBe(2)
  const january = periodStatistics(source, 'month', monday)
  const all = periodStatistics(source, 'all', monday)
  expect(january.habits[0]).toMatchObject({
    relapses: 1,
    latest: '2026-02-02',
    record: { current: 3, longest: 24 },
  })
  expect(all.habits[0]?.relapses).toBe(2)
  expect(january.tasks[0]?.record).toBe(all.tasks[0]?.record)
  expect(january.habits[0]?.record).toBe(all.habits[0]?.record)
  plan.activity.archivedOn = '2026-02-03'
  expect(statisticsHistory([plan], '2026-02-05').records[0]).toMatchObject({
    current: null,
    longest: 24,
  })
})

describe('heatmap', () => {
  it.each([
    [0, 'missed'],
    [1, 'low'],
    [49, 'low'],
    [50, 'medium'],
    [74, 'medium'],
    [75, 'high'],
    [99, 'high'],
    [100, 'complete'],
  ] as const)('maps %i percent to %s', (done, state) => {
    const plans = Array.from({ length: 100 }, (_, i) =>
      history(daily, i < done ? [monday] : [], String(i)),
    )
    const { days } = statisticsHistory(plans, tuesday)
    expect(intensity(days.get(monday), monday, tuesday)).toBe(state)
  })

  it('lays out Monday-first columns and leaves empty, pending and future days neutral', () => {
    const source = statisticsHistory(
      [
        history(scheduled),
        history(weekly, [monday, tuesday], 'b'),
        history(habit, [wednesday], 'c'),
      ],
      wednesday,
    )
    const { days } = source
    const compact = heatmap(days, wednesday)
    expect(compact).toHaveLength(140)
    expect(compact.slice(-7).map(({ state }) => state)).toEqual([
      'missed',
      ...Array<string>(6).fill('neutral'),
    ])
    expect(compact.at(-7)).toMatchObject({ date: monday, day: { rate: 0, missed: 1 } })
    expect(compact.at(-6)?.day).toBeUndefined()
    expect(compact.at(-5)).toMatchObject({ date: wednesday, day: { pending: 1, missed: 0 } })
    expect(compact.at(-4)).toMatchObject({ date: thursday, day: undefined })
    expect(heatmap(days, wednesday, 52)).toHaveLength(364)
    expect(periodStatistics(source, 'week', wednesday).overall).toMatchObject({
      completed: 0,
      mandatory: 2,
      missed: 1,
      pending: 1,
    })
  })
})
