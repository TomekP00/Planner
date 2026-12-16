import type { Table } from 'dexie'
import { db } from '../db'
import { replaceAll } from './writes'
import { validateBackup } from '../../domain/backup/validation'
import type { BackupData } from '../../domain/backup/format'
import { scheduleOn } from '../../domain/activities/scheduling'
import type { LocalDate } from '../../utils/localDate'
import { listCategories } from './categories'

export function readSettings(today: LocalDate) {
  return db.transaction('r', db.tables, async () => {
    const [activities, categories, versions, completions, relapses, exceptions, settings] =
      await Promise.all([
        db.activities.orderBy('sortOrder').toArray(),
        listCategories(),
        db.scheduleVersions.toArray(),
        db.completions.count(),
        db.relapses.count(),
        db.occurrenceExceptions.count(),
        db.settings.count(),
      ])
    const plans = activities.map((activity) => ({
      activity,
      schedule: scheduleOn({ activity, versions, exceptions: [] }, activity.archivedOn ?? today),
    }))
    const active = plans.filter(({ activity }) => !activity.archivedOn)
    const archived = plans.filter(({ activity }) => activity.archivedOn)
    const categoryCounts = new Map<string, number>()
    for (const { categoryId } of activities)
      if (categoryId) categoryCounts.set(categoryId, (categoryCounts.get(categoryId) ?? 0) + 1)
    return {
      active,
      archived,
      categories,
      categoryCounts,
      hasData: Boolean(
        activities.length ||
        categories.length ||
        versions.length ||
        completions ||
        relapses ||
        exceptions ||
        settings,
      ),
      counts: {
        active: active.length,
        archived: archived.length,
        categories: categories.length,
        completions,
        relapses,
      },
    }
  })
}
export type SettingsData = Awaited<ReturnType<typeof readSettings>>

function checkStores(data: BackupData) {
  if (
    db.tables.length !== Object.keys(data).length ||
    db.tables.some((table) => !Object.hasOwn(data, table.name))
  )
    throw new Error('Unrecognized database schema')
}

export function readBackupData(): Promise<BackupData> {
  return db.transaction('r', db.tables, async () => {
    const data = {
      activities: await db.activities.toArray(),
      categories: await db.categories.toArray(),
      completions: await db.completions.toArray(),
      relapses: await db.relapses.toArray(),
      scheduleVersions: await db.scheduleVersions.toArray(),
      occurrenceExceptions: await db.occurrenceExceptions.toArray(),
      settings: await db.settings.toArray(),
    }
    checkStores(data)
    return data
  })
}

async function clearStores() {
  for (const table of db.tables) await table.clear()
}

export async function restoreDatabase(
  input: unknown,
  acknowledged: boolean,
  onProgress?: (percent: number) => void,
) {
  // Own the validated values for the entire transaction, including any lock wait.
  const { data, preferences } = validateBackup(structuredClone(input))
  checkStores(data)
  const total = Object.values(data).reduce((count, rows) => count + rows.length, 0)
  let written = 0

  // Bound pending requests without splitting the transaction. Only the
  // caller can report completion, after the entire transaction commits.
  async function insertRows<T>(table: Table<T>, rows: T[]) {
    const size = 500
    for (let start = 0; start < rows.length; start += size) {
      const batch = rows.slice(start, start + size)
      await table.bulkAdd(batch)
      written += batch.length
      if (total > size && written < total) onProgress?.(Math.floor((100 * written) / total))
    }
  }

  await replaceAll(async () => {
    // A second tab may have populated an empty database during preview.
    if (!acknowledged) {
      for (const table of db.tables)
        if (await table.count()) throw new Error('Confirmation required')
    }
    await clearStores()
    await insertRows(db.categories, data.categories)
    await insertRows(db.activities, data.activities)
    await insertRows(db.scheduleVersions, data.scheduleVersions)
    await insertRows(db.occurrenceExceptions, data.occurrenceExceptions)
    await insertRows(db.completions, data.completions)
    await insertRows(db.relapses, data.relapses)
    await insertRows(db.settings, data.settings)
  })
  return preferences
}

export const resetPhrase = 'USUŃ'
export async function resetDatabase(phrase: string) {
  if (phrase !== resetPhrase) throw new Error('Confirmation required')
  await replaceAll(clearStores)
}
