import { version } from '../../../package.json'
import { databaseSchemaVersion } from '../../database/schema'
import type {
  Activity,
  Category,
  Completion,
  OccurrenceException,
  Relapse,
  ScheduleVersion,
  Settings,
} from '../activities/models'
import type { Theme } from '../../app/theme'

export const appVersion = version
export const backupFormat = 'daily-backup'
export const formatVersion = 1
export const maxBackupBytes = 20 * 1024 * 1024

export type BackupData = {
  activities: Activity[]
  categories: Category[]
  completions: Completion[]
  relapses: Relapse[]
  scheduleVersions: ScheduleVersion[]
  occurrenceExceptions: OccurrenceException[]
  settings: Settings[]
}

export function makeBackup(data: BackupData, theme: Theme, now: Date) {
  return {
    format: backupFormat,
    formatVersion,
    appVersion,
    databaseSchemaVersion,
    exportedAt: now.toISOString(),
    data,
    preferences: { theme },
  }
}

export type Backup = ReturnType<typeof makeBackup>

export function backupCounts(data: BackupData) {
  const archived = data.activities.filter((row) => row.archivedOn).length
  return {
    active: data.activities.length - archived,
    archived,
    categories: data.categories.length,
    completions: data.completions.length,
    relapses: data.relapses.length,
  }
}
