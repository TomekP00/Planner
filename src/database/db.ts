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

class DailyDatabase extends Dexie {
  declare activities: EntityTable<Activity, 'id'>
  declare categories: EntityTable<Category, 'id'>
  declare completions: EntityTable<Completion, 'id'>
  declare relapses: EntityTable<Relapse, 'id'>
  declare scheduleVersions: EntityTable<ScheduleVersion, 'id'>
  declare occurrenceExceptions: EntityTable<OccurrenceException, 'id'>
  declare settings: EntityTable<Settings, 'id'>

  constructor() {
    super('DailyDB')
    this.version(1).stores({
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
