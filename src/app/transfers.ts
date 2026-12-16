import { format } from 'date-fns'
import { currentTheme, changeTheme } from './theme'
import { readBackupData, resetDatabase, restoreDatabase } from '../database/repositories/data'
import { makeBackup, type Backup } from '../domain/backup/format'
import { parseBackup } from '../domain/backup/validation'

const lastKey = 'daily.lastExport'
let channel: BroadcastChannel | undefined

export function subscribeToReplacement(onChange: () => void) {
  if (typeof BroadcastChannel === 'undefined') return
  try {
    channel = new BroadcastChannel('daily-data-replaced')
    channel.onmessage = onChange
  } catch {
    return
  }
  return () => {
    channel?.close()
    channel = undefined
  }
}

export function lastExport() {
  try {
    const value = localStorage.getItem(lastKey)
    if (value && Number.isFinite(Date.parse(value))) return value
  } catch {
    /* Storage can be disabled. */
  }
}

export function rememberExport() {
  const time = new Date().toISOString()
  try {
    localStorage.setItem(lastKey, time)
    return { time, persisted: true }
  } catch {
    return { time, persisted: false }
  }
}

let preparing: Promise<File> | undefined

export function exportFile() {
  preparing ??= prepareFile().finally(() => {
    preparing = undefined
  })
  return preparing
}

async function prepareFile() {
  const data = await readBackupData()
  const now = new Date()
  const text = JSON.stringify(makeBackup(data, currentTheme(), now))
  // Check the wire representation, where undefined optional fields are absent.
  parseBackup(text)
  return new File([text], 'daily-backup-' + format(now, 'yyyy-MM-dd-HHmmss') + '.json', {
    type: 'application/json',
  })
}

export function supportsFileShare(file: File) {
  try {
    return typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] }) === true
  } catch {
    return false
  }
}

export function downloadBackup(file: File) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  try {
    link.href = url
    link.download = file.name
    document.body.append(link)
    link.click()
  } finally {
    link.remove()
    // Safari can consume the URL asynchronously after click returns.
    window.setTimeout(() => URL.revokeObjectURL(url), 60000)
  }
}

function notifyOtherTabs(operation: 'reset' | 'restore') {
  try {
    channel?.postMessage(operation)
  } catch {
    // A closed channel cannot roll back a completed transaction. Dexie still
    // invalidates its live queries independently.
  }
}

export async function restoreBackup(
  backup: Backup,
  acknowledged: boolean,
  onProgress?: (percent: number) => void,
) {
  const preferences = await restoreDatabase(backup, acknowledged, onProgress)
  // Browser preferences are separate from the committed IndexedDB transaction.
  const saved = changeTheme(preferences.theme === 'dark')
  notifyOtherTabs('restore')
  return saved
}

export async function resetData(phrase: string) {
  await resetDatabase(phrase)
  try {
    localStorage.removeItem(lastKey)
    return true
  } catch {
    return false
  } finally {
    notifyOtherTabs('reset')
  }
}
