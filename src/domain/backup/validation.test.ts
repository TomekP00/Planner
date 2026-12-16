import { expect, it } from 'vitest'
import { makeBackup, maxBackupBytes, type BackupData } from './format'
import { BackupError, parseBackup, readBackupFile } from './validation'

const activityId = crypto.randomUUID()
const date = '2026-01-05'
const task = {
  id: activityId,
  name: 'Daily',
  type: 'scheduled',
  weekdays: [1, 3],
  createdAt: 100,
  updatedAt: 200,
  startDate: date,
  sortOrder: 0,
} as const
const completion = { id: crypto.randomUUID(), date, activityId, createdAt: 120 } as const
const version = {
  id: crypto.randomUUID(),
  activityId,
  effectiveFrom: '2026-01-06',
  schedule: { type: 'daily' },
} as const
const exception = { id: crypto.randomUUID(), activityId, date, kind: 'skip' } as const
const data: BackupData = {
  activities: [task],
  categories: [],
  completions: [completion],
  relapses: [],
  occurrenceExceptions: [exception],
  scheduleVersions: [version],
  settings: [],
}
const valid = makeBackup(data, 'light', new Date(2026, 0, 20, 12))

it('preserves a completion hidden by a later skip and schedule change', () => {
  expect(parseBackup(JSON.stringify(valid))).toEqual(valid)
})
it('rejects invalid JSON and checks file size before reading', async () => {
  expect(() => parseBackup('{')).toThrow(BackupError)
  await expect(readBackupFile({ size: maxBackupBytes + 1 } as File)).rejects.toThrow('20 MiB')
})

it.each([
  { format: 'other' },
  { formatVersion: 2 },
  { databaseSchemaVersion: 99 },
  { appVersion: 1 },
  { exportedAt: '2026-02-31T12:00:00.000Z' },
  { data: null },
  { preferences: {} },
  { preferences: { theme: 'blue' } },
  { preferences: { theme: 'light', other: true } },
  { unexpected: true },
])('rejects unsupported metadata or preferences %j', (patch) => {
  expect(() => parseBackup(JSON.stringify({ ...valid, ...patch }))).toThrow(BackupError)
})

it.each([
  { otherTable: [] },
  { settings: undefined },
  { activities: 'bad' },
  { activities: [null] },
  { settings: [{ id: crypto.randomUUID(), showCompleted: 'yes' }] },
  { categories: [{ id: crypto.randomUUID(), name: ' ', sortOrder: 0 }] },
  { activities: [task, task] },
  { completions: [completion, { ...completion, id: crypto.randomUUID() }] },
  { completions: [{ ...completion, activityId: crypto.randomUUID() }] },
  { completions: [{ ...completion, date: '2026-01-04' }] },
  { completions: [{ ...completion, date: '2026-02-01' }] },
  { completions: [{ ...completion, createdAt: 'yesterday' }] },
  { relapses: [completion] },
  { scheduleVersions: [version, { ...version, id: crypto.randomUUID() }] },
  { scheduleVersions: [{ ...version, schedule: { type: 'weeklyGoal', target: 2 } }] },
  { scheduleVersions: [{ ...version, effectiveFrom: '2025-12-29' }] },
  { occurrenceExceptions: [exception, { ...exception, id: crypto.randomUUID() }] },
  { occurrenceExceptions: [{ ...exception, kind: 'delete' }] },
  { occurrenceExceptions: [{ ...exception, kind: 'override', name: 2 }] },
  { occurrenceExceptions: [{ ...exception, activityId: crypto.randomUUID() }] },
])('rejects malformed or inconsistent tables %j', (patch) => {
  expect(() => parseBackup(JSON.stringify({ ...valid, data: { ...data, ...patch } }))).toThrow(
    BackupError,
  )
})

it.each([
  { name: 42 },
  { name: '  ' },
  { id: 'invalid' },
  { createdAt: -1 },
  { updatedAt: 1 },
  { updatedAt: 1.5 },
  { priority: 'urgent' },
  { trackStreak: 'true' },
  { startDate: '2025-02-29' },
  { categoryId: crypto.randomUUID() },
  { type: 'unknown' },
  { type: 'daily', target: 3 },
  { weekdays: [] },
  { weekdays: [2, 2] },
  { weekdays: [0, 8] },
  { sortOrder: null },
  { cachedStreak: 99 },
  { archivedOn: '2026-01-02' },
  { archivePeriods: [{ from: '2026-01-07', until: '2026-01-06' }] },
  {
    archivePeriods: [
      { from: '2026-01-07', until: '2026-01-10' },
      { from: '2026-01-09', until: '2026-01-12' },
    ],
  },
  { archivePeriods: [{ from: '2026-01-07', until: '2026-01-10' }], archivedOn: '2026-01-08' },
])('rejects invalid activity %j', (patch) => {
  expect(() =>
    parseBackup(
      JSON.stringify({ ...valid, data: { ...data, activities: [{ ...task, ...patch }] } }),
    ),
  ).toThrow(BackupError)
})

it('rejects weekly changes outside Monday, impossible targets and wrong-kind events', () => {
  const goal = { ...task, type: 'weeklyGoal', target: 3, weekdays: undefined }
  const edited = {
    ...version,
    effectiveFrom: '2026-01-06',
    schedule: { type: 'weeklyGoal', target: 5 },
  }
  const payload = {
    ...valid,
    data: { ...data, activities: [goal], occurrenceExceptions: [], scheduleVersions: [edited] },
  }
  expect(() => parseBackup(JSON.stringify(payload))).toThrow()
  const monday = { ...edited, effectiveFrom: '2026-01-12' }
  payload.data.scheduleVersions = [monday]
  expect(parseBackup(JSON.stringify(payload)).data.scheduleVersions).toHaveLength(1)
  goal.target = 8
  expect(() => parseBackup(JSON.stringify(payload))).toThrow()
  expect(() =>
    parseBackup(
      JSON.stringify({
        ...payload,
        data: {
          ...payload.data,
          scheduleVersions: [],
          activities: [{ ...task, type: 'abstinence', weekdays: undefined }],
        },
      }),
    ),
  ).toThrow()
})
