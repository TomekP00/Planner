import type { ActivityMetadata, Category, OccurrenceChange, Schedule } from './models'

function requiredName(value: string) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Name is required')
  return value.trim()
}

function optionalText(value?: string) {
  if (value === undefined) return undefined
  if (typeof value !== 'string') throw new Error('Expected text')
  return value.trim() || undefined
}

export function activityMetadata(input: ActivityMetadata): ActivityMetadata {
  const { priority, categoryId } = input
  if (priority !== undefined && !['low', 'medium', 'high'].includes(priority)) {
    throw new Error('Invalid priority')
  }
  if (categoryId !== undefined && !optionalText(categoryId)) throw new Error('Invalid category ID')
  return {
    name: requiredName(input.name),
    description: optionalText(input.description),
    icon: optionalText(input.icon),
    priority,
    categoryId,
  }
}

export function categoryMetadata(input: Pick<Category, 'name' | 'icon' | 'color'>) {
  return {
    name: requiredName(input.name),
    color: optionalText(input.color),
    icon: optionalText(input.icon),
  }
}

export function validateSchedule(input: Schedule): Schedule {
  switch (input.type) {
    case 'daily':
    case 'abstinence':
      return { type: input.type }
    case 'scheduled': {
      const days = input.weekdays
      if (
        !Array.isArray(days) ||
        !days.length ||
        days.some((d) => !Number.isInteger(d) || d < 1 || d > 7)
      ) {
        throw new RangeError('Expected at least one ISO weekday from 1 to 7')
      }
      return { type: 'scheduled', weekdays: [...new Set(days)].sort() }
    }
    case 'weeklyGoal':
      if (!Number.isInteger(input.target) || input.target < 1 || input.target > 7) {
        throw new RangeError('Weekly target must be an integer from 1 to 7')
      }
      return { type: 'weeklyGoal', target: input.target }
    default:
      throw new Error('Invalid activity type')
  }
}

export function validateChange(change: OccurrenceChange): OccurrenceChange {
  if (change.kind === 'skip') return { kind: 'skip' }
  if (change.kind !== 'override') throw new Error('Invalid occurrence change')
  return {
    kind: 'override',
    name: change.name === undefined ? undefined : requiredName(change.name),
    description: optionalText(change.description),
  }
}
