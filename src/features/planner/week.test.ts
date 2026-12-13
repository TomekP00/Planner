import { describe, expect, it } from 'vitest'
import { currentWeek } from './week'

describe('currentWeek', () => {
  it('formats a Monday to Sunday week across New Year in local time', () => {
    const dates = currentWeek(new Date(2027, 0, 1, 0, 5))
    expect(dates).toHaveLength(7)
    expect(dates.at(0)).toMatchObject({ key: '2026-12-28', label: 'Pon' })
    expect(dates.at(4)).toMatchObject({ key: '2027-01-01', fullName: 'piątek, 1 stycznia' })
    expect(dates.at(-1)).toMatchObject({ key: '2027-01-03', label: 'Niedz' })
  })

  it('includes leap day in a week ending on Sunday in March', () => {
    const dates = currentWeek(new Date(2024, 2, 3))
    expect(dates.map((item) => item.number)).toEqual([26, 27, 28, 29, 1, 2, 3])
  })
})
