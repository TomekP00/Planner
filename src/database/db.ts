import Dexie, { type EntityTable } from 'dexie'
import type {
  Activity,
  Category,
  Completion,
  OccurrenceException,
  Relapse,
  ScheduleVersion,
  Settings,
} from '../domain/activities/models'
import { databaseSchemaVersion } from './schema'

let pending = 0

export function hasPendingTransactions() {
  return pending > 0
}

class DailyDatabase extends Dexie {
  declare activities: EntityTable<Activity, 'id'>
  declare categories: EntityTable<Category, 'id'>
  declare completions: EntityTable<Completion, 'id'>
  declare relapses: EntityTable<Relapse, 'id'>
  declare scheduleVersions: EntityTable<ScheduleVersion, 'id'>
  declare occurrenceExceptions: EntityTable<OccurrenceException, 'id'>
  declare settings: EntityTable<Settings, 'id'>

  constructor() {
    const testing = import.meta.env.MODE === 'test' || import.meta.env.MODE === 'e2e'
    super(testing ? 'DailyTestDB' : 'DailyDB')
    // Include implicit live-query reads as well as explicit repository transactions.
    this.use({
      stack: 'dbcore',
      name: 'PendingTransactions',
      create: (core) => ({
        ...core,
        transaction(stores, mode, options) {
          const transaction = core.transaction(stores, mode, options)
          if (transaction instanceof IDBTransaction) {
            pending++
            const finish = () => {
              pending--
            }
            transaction.addEventListener('complete', finish, { once: true })
            transaction.addEventListener('abort', finish, { once: true })
          }
          return transaction
        },
      }),
    })
    this.version(databaseSchemaVersion).stores({
      activities: 'id, sortOrder, categoryId, archivedOn',
      categories: 'id, sortOrder',
      completions: 'id, &[activityId+date], activityId, date',
      relapses: 'id, &[activityId+date], activityId, date',
      scheduleVersions: 'id, &[activityId+effectiveFrom], activityId',
      occurrenceExceptions: 'id, &[activityId+date], activityId, date',
      settings: 'id',
    })
  }
}

// Dexie opens the database lazily on the first query.
export const db = new DailyDatabase()
