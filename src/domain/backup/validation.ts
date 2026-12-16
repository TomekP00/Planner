import { databaseSchemaVersion } from '../../database/schema'
import { parseLocalDate, weekStart, weekday, type LocalDate } from '../../utils/localDate'
import type { Activity, Schedule } from '../activities/models'
import { isMandatory } from '../activities/scheduling'
import {
  activityMetadata,
  categoryMetadata,
  validateChange,
  validateSchedule,
} from '../activities/validation'
import { backupFormat, formatVersion, maxBackupBytes, type Backup, type BackupData } from './format'

export class BackupError extends Error {}

function check(valid: unknown): asserts valid {
  if (!valid) throw new BackupError('Kopia zawiera nieprawidłowe lub niekompletne dane.')
}

// Unknown fields are rejected, including unknown tables in a newer snapshot.
function fields(value: unknown, keys: readonly string[]): asserts value is Record<string, unknown> {
  check(value && typeof value === 'object' && !Array.isArray(value))
  for (const key of Object.keys(value)) check(keys.includes(key))
}

function date(value: LocalDate) {
  parseLocalDate(value)
}

function timestamp(value: number) {
  check(Number.isSafeInteger(value) && value >= 0 && Number.isFinite(new Date(value).getTime()))
}

function identifier(value: string) {
  check(
    typeof value === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value),
  )
}

function schedule(value: Schedule, extra: string[] = []) {
  const config =
    value.type === 'weeklyGoal' ? ['target'] : value.type === 'scheduled' ? ['weekdays'] : []
  fields(value, ['type', ...config, ...extra])
  validateSchedule(value)
  if (value.type === 'scheduled') check(new Set(value.weekdays).size === value.weekdays.length)
}

function validateActivity(activity: Activity, latest: string) {
  schedule(activity, [
    'id',
    'sortOrder',
    'name',
    'description',
    'icon',
    'priority',
    'categoryId',
    'startDate',
    'archivedOn',
    'archivePeriods',
    'createdAt',
    'updatedAt',
    ...(activity.type === 'abstinence' ? [] : ['trackStreak']),
  ])
  activityMetadata(activity)
  check(activity.trackStreak === undefined || typeof activity.trackStreak === 'boolean')
  timestamp(activity.createdAt)
  timestamp(activity.updatedAt)
  check(activity.updatedAt >= activity.createdAt)
  date(activity.startDate)
  if (activity.type === 'abstinence') check(activity.startDate <= latest)
  // A positive activity can be archived before its planned first day.
  // Its creation day may have been as early as UTC-12 on the source device.
  const earliestCreation = new Date(activity.createdAt - 12 * 3600000).toISOString().slice(0, 10)
  let previous =
    activity.type !== 'abstinence' && earliestCreation < activity.startDate
      ? earliestCreation
      : activity.startDate
  if (activity.archivePeriods !== undefined) {
    check(Array.isArray(activity.archivePeriods))
    for (const period of activity.archivePeriods) {
      fields(period, ['from', 'until'])
      date(period.from)
      date(period.until)
      check(previous <= period.from && period.from < period.until && period.until <= latest)
      previous = period.until
    }
  }
  if (activity.archivedOn !== undefined) {
    date(activity.archivedOn)
    check(previous <= activity.archivedOn && activity.archivedOn <= latest)
  }
}

const tables = [
  'activities',
  'categories',
  'completions',
  'relapses',
  'scheduleVersions',
  'occurrenceExceptions',
  'settings',
] as const satisfies readonly (keyof BackupData)[]

function validateTables(data: BackupData, latest: string) {
  fields(data, tables)
  for (const table of tables) {
    const rows = data[table]
    check(Array.isArray(rows))
    const ids = new Set<string>()
    const pairs = new Set<string>()
    const positions = new Set<number>()
    for (const row of rows) {
      check(row && typeof row === 'object')
      identifier(row.id)
      check(!ids.has(row.id))
      ids.add(row.id)
      if (table === 'activities' || table === 'categories') {
        check(
          'sortOrder' in row &&
            Number.isSafeInteger(row.sortOrder) &&
            row.sortOrder >= 0 &&
            row.sortOrder < Number.MAX_SAFE_INTEGER,
        )
        check(!positions.has(row.sortOrder))
        positions.add(row.sortOrder)
      }
      if ('activityId' in row) {
        identifier(row.activityId)
        const key = row.activityId + ('date' in row ? row.date : row.effectiveFrom)
        check(!pairs.has(key))
        pairs.add(key)
      }
    }
  }

  for (const category of data.categories) {
    fields(category, ['id', 'name', 'sortOrder', 'color', 'icon'])
    categoryMetadata(category)
  }
  const categories = new Set(data.categories.map((category) => category.id))
  const activities = new Map<string, Activity>()
  for (const activity of data.activities) {
    validateActivity(activity, latest)
    check(activity.categoryId === undefined || categories.has(activity.categoryId))
    activities.set(activity.id, activity)
  }
  for (const row of data.settings) {
    fields(row, ['id', 'showCompleted'])
    check(row.showCompleted === undefined || typeof row.showCompleted === 'boolean')
  }
  for (const row of data.scheduleVersions) {
    fields(row, ['id', 'activityId', 'effectiveFrom', 'schedule'])
    const activity = activities.get(row.activityId)
    check(activity && activity.type !== 'abstinence')
    date(row.effectiveFrom)
    schedule(row.schedule)
    if (activity.type === 'weeklyGoal') {
      check(
        row.schedule.type === 'weeklyGoal' &&
          row.effectiveFrom >= weekStart(activity.startDate) &&
          weekday(row.effectiveFrom) === 1,
      )
    } else {
      check(
        (row.schedule.type === 'daily' || row.schedule.type === 'scheduled') &&
          row.effectiveFrom >= activity.startDate,
      )
    }
  }
  for (const row of data.occurrenceExceptions) {
    fields(row, [
      'id',
      'activityId',
      'date',
      'kind',
      ...(row.kind === 'override' ? ['name', 'description'] : []),
    ])
    const activity = activities.get(row.activityId)
    date(row.date)
    check(activity && isMandatory(activity) && row.date >= activity.startDate)
    validateChange(row)
  }
  for (const table of ['completions', 'relapses'] as const) {
    for (const row of data[table]) {
      fields(row, ['id', 'activityId', 'date', 'createdAt'])
      timestamp(row.createdAt)
      date(row.date)
      const activity = activities.get(row.activityId)
      check(activity && (activity.type === 'abstinence') === (table === 'relapses'))
      check(row.date >= activity.startDate && row.date <= latest)
      // Same-day archiving, skips and schedule edits can hide an existing
      // event. The stored event is still part of the backup.
      check(!activity.archivedOn || row.date <= activity.archivedOn)
      check(
        !activity.archivePeriods?.some(({ from, until }) => from < row.date && row.date < until),
      )
    }
  }
}

export function validateBackup(input: unknown): Backup {
  try {
    fields(input, [
      'format',
      'formatVersion',
      'appVersion',
      'databaseSchemaVersion',
      'exportedAt',
      'data',
      'preferences',
    ])
    if (input.format !== backupFormat) throw new BackupError('To nie jest kopia zapasowa Daily.')
    if (
      input.formatVersion !== formatVersion ||
      input.databaseSchemaVersion !== databaseSchemaVersion
    )
      throw new BackupError('Ta wersja kopii lub bazy danych nie jest obsługiwana.')
    check(
      typeof input.appVersion === 'string' &&
        /^\d+\.\d+\.\d+([+-][\w.+-]+)?$/.test(input.appVersion),
    )
    check(typeof input.exportedAt === 'string')
    const exported = new Date(input.exportedAt)
    check(exported.toISOString() === input.exportedAt)
    fields(input.preferences, ['theme'])
    check(input.preferences.theme === 'light' || input.preferences.theme === 'dark')
    // The exporting device may use a different local date (up to UTC+14).
    const latest = new Date(exported.getTime() + 14 * 3600000).toISOString().slice(0, 10)
    validateTables(input.data as BackupData, latest)
    return input as Backup
  } catch (error) {
    if (error instanceof BackupError) throw error
    throw new BackupError('Nieprawidłowe daty, harmonogramy lub pola w kopii.')
  }
}

export function parseBackup(text: string) {
  let input: unknown
  try {
    input = JSON.parse(text)
  } catch {
    throw new BackupError('Nie udało się odczytać JSON. Sprawdź plik kopii.')
  }
  return validateBackup(input)
}

export async function readBackupFile(file: File) {
  if (file.size > maxBackupBytes)
    throw new BackupError('Plik jest za duży. Maksymalny rozmiar to 20 MiB.')
  const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
  return parseBackup(text)
}
