import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { changeTheme, currentTheme } from '../app/theme'
import { exportFile, lastExport, rememberExport, resetData, restoreBackup } from '../app/transfers'
import { localDates } from '../utils/localDate'
import { backupCounts, appVersion } from '../domain/backup/format'
import { BackupError, readBackupFile } from '../domain/backup/validation'
import { statisticsHistory, periodStatistics } from '../domain/statistics/statistics'
import { calculateStreak } from '../domain/streaks/streaks'
import { db } from './db'
import {
  createActivity,
  archiveActivity,
  ArchiveDateError,
  restoreActivity,
  updateActivityOrder,
  permanentlyDeleteActivity,
} from './repositories/activities'
import {
  createCategory,
  updateCategory,
  updateCategoryOrder,
  deleteCategory,
} from './repositories/categories'
import { markCompleted, registerRelapse } from './repositories/history'
import { setOccurrenceException, updateSchedule } from './repositories/schedules'
import { readStatisticsHistory, readCalendarRange, readDay } from './repositories/queries'
import { readSettings, readBackupData, resetDatabase, restoreDatabase } from './repositories/data'
import { DatabaseBusyError } from './repositories/writes'

const start = '2026-01-05'
const today = '2026-01-16'
const january = (day: number) => vi.setSystemTime(new Date(2026, 0, day, 12, 30, 45))
beforeEach(async () => {
  expect(db.name).toBe('DailyTestDB')
  vi.useFakeTimers({ toFake: ['Date'] })
  january(5)
  await db.open()
  changeTheme(false)
  localStorage.setItem('another-app', 'untouched')
})
afterEach(async () => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
  await Promise.all(db.tables.map((table) => table.clear()))
  for (const key of ['another-app', 'daily.theme', 'daily.lastExport']) localStorage.removeItem(key)
})

async function populate() {
  const personal = await createCategory({ name: 'Dom', color: 'pink', icon: 'heart' })
  const category = await createCategory({ name: 'Zdrowie' })
  await updateCategory(category.id, { color: 'blue', icon: 'book', name: 'Nauka' })
  await updateCategoryOrder([category.id, personal.id])
  const meta = { categoryId: category.id, trackStreak: true }
  const task = await createActivity({
    ...meta,
    type: 'daily',
    name: 'Czytanie',
    description: 'Dziennik',
    priority: 'high',
  })
  const scheduled = await createActivity({
    ...meta,
    type: 'scheduled',
    name: 'Spacer',
    weekdays: [1, 3],
  })
  const goal = await createActivity({ ...meta, type: 'weeklyGoal', name: 'Basen', target: 2 })
  const habit = await createActivity({
    type: 'abstinence',
    name: 'Bez cukru',
    categoryId: category.id,
    startDate: '2025-12-01',
  })
  await updateActivityOrder([habit.id, task.id, goal.id, scheduled.id])
  await db.settings.add({ id: crypto.randomUUID(), showCompleted: false })
  for (const item of [task, scheduled, goal]) await markCompleted(item.id, start)
  await registerRelapse(habit.id, start)
  await updateSchedule(goal.id, { type: 'weeklyGoal', target: 3 })
  january(7)
  await markCompleted(goal.id, '2026-01-06')
  await updateSchedule(scheduled.id, { type: 'scheduled', weekdays: [2, 4] })
  await setOccurrenceException(scheduled.id, '2026-01-07', {
    kind: 'override',
    name: 'Długi spacer',
  })
  await markCompleted(scheduled.id, '2026-01-07')
  await setOccurrenceException(task.id, '2026-01-06', { kind: 'skip' })
  for (const item of [task, habit, scheduled]) await archiveActivity(item.id)
  january(12)
  await restoreActivity(task.id)
  await restoreActivity(habit.id)
  await markCompleted(task.id, '2026-01-12')
  await markCompleted(goal.id, '2026-01-12')
  january(16)
  await registerRelapse(habit.id, '2026-01-13')
  changeTheme(true)
  return { category, task, goal, scheduled, habit }
}
async function snapshot() {
  // JSON omits absent optional properties. Compare values, not export times.
  const data = await readBackupData()
  const histories = await readStatisticsHistory(today)
  const { indicators } = await readCalendarRange(start, today, today)
  const history = statisticsHistory(histories, today)
  return {
    data: JSON.parse(JSON.stringify(data)) as typeof data,
    ordered: histories.map((h) => h.activity.id),
    calendar: [...indicators],
    streaks: histories.map((h) => calculateStreak(h, today)),
    day: await readDay(start),
    current: await readDay(today),
    statistics: periodStatistics(history, 'all', today),
    records: history.records,
  }
}

describe('versioned backups', () => {
  it('refuses to archive across later local history after travel and retains an exportable timeline', async () => {
    const task = await createActivity({ name: 'Spacer', type: 'daily' })
    const habit = await createActivity({ name: 'Cukier', type: 'abstinence' })
    const paused = await createActivity({ name: 'Plan', type: 'daily' })
    await archiveActivity(paused.id)
    january(7)
    await restoreActivity(paused.id)
    await markCompleted(task.id, '2026-01-07')
    await registerRelapse(habit.id, '2026-01-07')
    january(6)
    for (const { id } of [task, habit, paused]) {
      await expect(archiveActivity(id)).rejects.toBeInstanceOf(ArchiveDateError)
    }
    january(7)
    const backup = await readBackupFile(await exportFile())
    expect(backupCounts(backup.data)).toMatchObject({ active: 3, completions: 1, relapses: 1 })
    await archiveActivity(task.id)
    expect((await readBackupFile(await exportFile())).data.completions).toHaveLength(1)
  })

  it('shares one pending export and allows a retry after a read failure', async () => {
    vi.spyOn(db.activities, 'toArray').mockRejectedValueOnce(new Error('Read failed'))
    const pending = exportFile()
    expect(exportFile()).toBe(pending)
    await expect(pending).rejects.toThrow('Read failed')
    expect(lastExport()).toBeUndefined()
    expect((await readBackupFile(await exportFile())).data.activities).toEqual([])
  })

  it('retains a pause before the planned start of a future goal through export and replacement', async () => {
    const { id } = await createActivity({
      name: 'Basen',
      type: 'weeklyGoal',
      target: 2,
      startDate: '2026-01-21',
    })
    await archiveActivity(id)
    const backup = await readBackupFile(await exportFile())
    expect(backup.data.activities[0]?.archivedOn).toBe(start)
    await restoreDatabase(backup, true)
    january(16)
    await restoreActivity(id)
    const restored = await readBackupFile(await exportFile())
    expect(restored.data.activities[0]?.archivePeriods).toEqual([{ from: start, until: today }])
    expect((await readDay(today)).weeklyGoals).toHaveLength(0)
    expect((await readDay('2026-01-21')).weeklyGoals).toHaveLength(1)
  })

  it('exports all stores even when empty with local filename, ISO time, actual versions and only the theme', async () => {
    const file = await exportFile()
    expect(file.name).toBe('daily-backup-2026-01-05-123045.json')
    expect(file.type).toBe('application/json')
    const backup = await readBackupFile(file)
    expect(backup).toMatchObject({
      format: 'daily-backup',
      formatVersion: 1,
      appVersion,
      databaseSchemaVersion: db.verno,
      exportedAt: new Date().toISOString(),
    })
    expect(backup.preferences).toEqual({ theme: 'light' })
    expect(Object.keys(backup.data).sort()).toEqual(db.tables.map((table) => table.name).sort())
    expect(Object.values(backup.data).every((rows) => rows.length === 0)).toBe(true)
    expect(lastExport()).toBeUndefined()
    expect(await file.text()).not.toContain('another-app')
  })

  it.each([true, false])(
    'round trips every persistent value and derived view into an empty database = %s',
    async (empty) => {
      await populate()
      const before = await snapshot()
      const backup = await readBackupFile(await exportFile())
      expect(backupCounts(backup.data)).toEqual({
        active: 3,
        archived: 1,
        categories: 2,
        completions: 7,
        relapses: 2,
      })
      expect(backup.data).toEqual(before.data)
      expect(backup.preferences.theme).toBe('dark')
      if (empty) await resetDatabase('USUŃ')
      else await createActivity({ type: 'daily', name: 'Unrelated' })
      changeTheme(false)
      expect(await restoreBackup(backup, !empty)).toBe(true)
      db.close()
      await db.open()
      expect(await snapshot()).toEqual(before)
      expect(currentTheme()).toBe('dark')
      expect(localStorage.getItem('daily.theme')).toBe('dark')
      expect(localStorage.getItem('another-app')).toBe('untouched')
    },
  )

  it('revalidates immediately before replacement and checks for writes since an empty preview', async () => {
    const backup = await readBackupFile(await exportFile())
    await populate()
    const original = await readBackupData()
    await expect(restoreBackup(backup, false)).rejects.toThrow('Confirmation')
    await expect(restoreDatabase({ ...backup, formatVersion: 2 }, true)).rejects.toThrow(
      BackupError,
    )
    await expect(
      restoreDatabase({ ...backup, data: { ...backup.data, activities: [{}] } }, true),
    ).rejects.toThrow(BackupError)
    expect(await readBackupData()).toEqual(original)
    expect(currentTheme()).toBe('dark')
  })

  it('rolls back earlier batches when a later history write fails, then retries cleanly', async () => {
    const { id } = await createActivity({ type: 'daily', name: 'Spacer', startDate: '2024-01-01' })
    const backup = await readBackupFile(await exportFile())
    backup.data.completions = [...localDates('2024-01-01', start)].map((date) => ({
      activityId: id,
      date,
      createdAt: Date.now(),
      id: crypto.randomUUID(),
    }))
    await createActivity({ type: 'daily', name: 'Zachowaj' })
    const original = await readBackupData()
    const insert = vi.spyOn(db.completions, 'bulkAdd')
    let written = 0
    function failLater() {
      if (++written === 601) throw new Error('Insufficient space')
    }
    db.completions.hook('creating', failLater)
    try {
      await expect(restoreBackup(backup, true)).rejects.toThrow()
      expect(written).toBeGreaterThan(600)
      expect(insert).toHaveBeenCalledTimes(2)
      expect(await readBackupData()).toEqual(original)
    } finally {
      db.completions.hook('creating').unsubscribe(failLater)
    }
    const progress: number[] = []
    await restoreBackup(backup, true, (value) => progress.push(value))
    expect(progress).toEqual([0, 67])
    expect(await db.completions.count()).toBe(736)
    expect((await readDay(start)).progress.percentage).toBe(100)
  })

  it('aborts all clears and inserts after an injected late bulk failure and leaves preferences alone', async () => {
    await populate()
    const backup = await readBackupFile(await exportFile())
    await createActivity({ name: 'Keep', type: 'daily' })
    changeTheme(false)
    const original = await readBackupData()
    vi.spyOn(db.settings, 'bulkAdd').mockRejectedValueOnce(new Error('Quota'))
    await expect(restoreBackup(backup, true)).rejects.toThrow('Quota')
    expect(await readBackupData()).toEqual(original)
    expect(currentTheme()).toBe('light')
    expect(localStorage.getItem('daily.theme')).toBe('light')
  })

  it('reports preference failure after a successful database commit', async () => {
    await populate()
    const backup = await readBackupFile(await exportFile())
    await resetDatabase('USUŃ')
    changeTheme(false)
    const stored = localStorage
    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new Error('denied')
      },
      getItem: stored.getItem.bind(stored),
    })
    expect(await restoreBackup(backup, false)).toBe(false)
    expect(await db.activities.count()).toBe(4)
    expect(currentTheme()).toBe('dark')
    expect(localStorage.getItem('daily.theme')).toBe('light')
  })

  it('prevents a competing edit, second import or reset during replacement', async () => {
    const backup = await readBackupFile(await exportFile())
    const first = restoreDatabase(backup, true)
    await expect(restoreDatabase(backup, true)).rejects.toBeInstanceOf(DatabaseBusyError)
    await expect(createActivity({ name: 'Race', type: 'daily' })).rejects.toBeInstanceOf(
      DatabaseBusyError,
    )
    await expect(resetDatabase('USUŃ')).rejects.toBeInstanceOf(DatabaseBusyError)
    await first
    expect(await db.activities.count()).toBe(0)
  })
})

describe('settings and removal', () => {
  it('shows the schedule in effect on the archive date, even after a later change takes effect', async () => {
    const { id } = await createActivity({ type: 'daily', name: 'Spacer' })
    await updateSchedule(id, { type: 'scheduled', weekdays: [2, 4] })
    await updateSchedule(id, { type: 'daily' }, '2026-01-12')
    january(7)
    await archiveActivity(id)
    january(16)
    expect((await readSettings(today)).archived[0]?.schedule).toEqual({
      type: 'scheduled',
      weekdays: [2, 4],
    })
    await restoreActivity(id)
    expect((await readSettings(today)).active[0]?.schedule).toEqual({ type: 'daily' })
  })

  it('restores activity histories across gaps without inventing missed days, then detaches a category', async () => {
    const { category, scheduled, habit, task } = await populate()
    const before = await readBackupData()
    const view = await readSettings(today)
    expect(view.active.map((item) => item.activity.id)).toContain(task.id)
    expect(view.archived.map((row) => row.activity.id)).toEqual([scheduled.id])
    expect(view.categoryCounts.get(category.id)).toBe(4)
    expect((await readDay('2026-01-09')).progress.mandatory).toBe(0)
    expect((await readDay('2026-01-12')).abstinence[0]?.streak.current).toBe(2)
    await restoreActivity(scheduled.id)
    await expect(permanentlyDeleteActivity(scheduled.id, '2026-01-07')).rejects.toThrow()
    expect(
      (await readSettings(today)).active.find((item) => item.activity.id === scheduled.id)
        ?.schedule,
    ).toEqual({ type: 'scheduled', weekdays: [2, 4] })
    expect((await readDay('2026-01-15')).progress.mandatory).toBe(1)
    await deleteCategory(category.id)
    const after = await readBackupData()
    expect(after.activities).toHaveLength(4)
    expect(after.activities.every((item) => !item.categoryId)).toBe(true)
    expect(after.completions).toEqual(before.completions)
    expect(after.relapses).toEqual(before.relapses)
    expect(after.scheduleVersions).toEqual(before.scheduleVersions)
    expect(after.occurrenceExceptions).toEqual(before.occurrenceExceptions)
    expect(after.activities.find((item) => item.id === habit.id)?.archivePeriods).toEqual([
      { from: '2026-01-07', until: '2026-01-12' },
    ])
    expect(after.activities.find((item) => item.id === scheduled.id)?.archivePeriods).toEqual([
      { from: '2026-01-07', until: today },
    ])
  })

  it('requires the exact phrase and rolls back an injected failure after other stores cleared', async () => {
    await populate()
    const original = await readBackupData()
    rememberExport()
    for (const invalid of ['', 'USUN', 'usuń', 'USUŃ '])
      await expect(resetData(invalid)).rejects.toThrow('Confirmation')
    vi.spyOn(db.tables.at(-1)!, 'clear').mockRejectedValueOnce(new Error('Failed to clear'))
    await expect(resetData('USUŃ')).rejects.toThrow('Failed to clear')
    expect(await readBackupData()).toEqual(original)
    expect(lastExport()).toBeDefined()
    await resetData('USUŃ')
    for (const table of db.tables) expect(await table.count()).toBe(0)
    expect(lastExport()).toBeUndefined()
    expect(localStorage.getItem('another-app')).toBe('untouched')
    expect(localStorage.getItem('daily.theme')).toBe('dark')
    expect(currentTheme()).toBe('dark')
  })
})
