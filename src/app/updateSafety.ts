import { hasPendingTransactions } from '../database/db'
import { writeLockName } from '../database/repositories/writes'

const dialogLock = 'daily:dialogs'

// Native modal dialogs cover editors, file transfers and confirmations. Keep a
// shared lock while open so another tab can also see that a draft may exist.
export function protectDialog() {
  let release: () => void = () => {}
  if (navigator.locks) {
    const open = new Promise<void>((resolve) => {
      release = resolve
    })
    void navigator.locks.request(dialogLock, { mode: 'shared' }, () => open).catch(() => {})
  }
  return release
}

export function busy() {
  return hasPendingTransactions() || !!document.querySelector('dialog[open], [data-dnd-dragging]')
}

export async function whenSafe(operation: () => Promise<void>): Promise<boolean> {
  const run = async () => {
    if (busy()) return false
    await operation()
    return true
  }
  if (busy()) return false
  if (!navigator.locks) return run()
  const options = { mode: 'exclusive', ifAvailable: true } as const
  return navigator.locks.request(dialogLock, options, (dialogs) => {
    if (!dialogs) return false
    // Shares the same name as every repository write, including import/reset.
    return navigator.locks.request(writeLockName, options, (writes) => (writes ? run() : false))
  })
}
