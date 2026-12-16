import Dexie, { type Table } from 'dexie'
import { db } from '../db'

// Ordinary writes share a lock. A restore/reset must acquire it exclusively,
// including against other tabs. Never queue a stale edit behind a replacement.
export const writeLockName = db.name + ':writes'
let replacing = false
export class DatabaseBusyError extends Error {}

async function locked<T>(mode: LockMode, run: () => Promise<T>): Promise<T> {
  const locks = globalThis.navigator?.locks
  if (!locks) return run()
  return locks.request(writeLockName, { mode, ifAvailable: true }, (lock) => {
    if (!lock) throw new DatabaseBusyError()
    return run()
  })
}

export async function write<T>(tables: Table[], action: () => Promise<T>): Promise<T> {
  const run = () => db.transaction('rw', tables, action)
  // The editor composes repository calls inside an existing transaction.
  if (Dexie.currentTransaction) return run()
  if (replacing) throw new DatabaseBusyError()
  return locked('shared', run)
}

export async function replaceAll(action: () => Promise<void>) {
  if (replacing || Dexie.currentTransaction) throw new DatabaseBusyError()
  replacing = true
  try {
    // All-store IDB transactions also serialize across tabs without Web Locks.
    await locked('exclusive', () => db.transaction('rw', db.tables, action))
  } finally {
    replacing = false
  }
}
