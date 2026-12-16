import type { StreakUnit } from '../domain/streaks/streaks'

export function days(value: number) {
  return `${value} ${value === 1 ? 'dzień' : 'dni'}`
}

const plurals = new Intl.PluralRules('pl')
export function streakText(value: number, unit: StreakUnit) {
  if (unit === 'days') return days(value)
  const few = plurals.select(value) === 'few'
  if (unit === 'weeks')
    return value + ' ' + (value === 1 ? 'tydzień' : few ? 'tygodnie' : 'tygodni')
  return value + ' ' + (value === 1 ? 'wykonanie' : few ? 'wykonania' : 'wykonań')
}
