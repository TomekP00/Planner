import 'fake-indexeddb/auto'
import { describe, expect, it, vi } from 'vitest'
import { db, hasPendingTransactions } from '../database/db'
import { busy, whenSafe } from './updateSafety'
import { isStandalone } from './pwa'

describe('update safeguards', () => {
  it('recognizes the standard standalone display mode', () => {
    expect(isStandalone(true)).toBe(true)
  })
  it('keeps unsaved forms and drags intact and allows an explicit retry', async () => {
    const apply = vi.fn(async () => {})
    for (const element of ['dialog', 'div']) {
      const node = document.createElement(element)
      node.setAttribute(element === 'dialog' ? 'open' : 'data-dnd-dragging', '')
      document.body.append(node)
      try {
        expect(busy()).toBe(true)
        expect(await whenSafe(apply)).toBe(false)
      } finally {
        node.remove()
      }
    }
    expect(apply).not.toHaveBeenCalled()
    expect(await whenSafe(apply)).toBe(true)
    expect(apply).toHaveBeenCalledTimes(1)
  })
  it.each(['r', 'rw'] as const)(
    'waits for the end of %s transactions, including aborted ones',
    async (mode) => {
      await db.open()
      expect(db.name).toEqual('DailyTestDB')
      const apply = vi.fn(async () => {})
      const run = async (abort: boolean) =>
        db.transaction(mode, db.activities, async () => {
          await db.activities.count()
          expect(hasPendingTransactions()).toBe(true)
          expect(await whenSafe(apply)).toBe(false)
          if (abort) throw new Error('Cancel')
        })
      await run(false)
      expect(hasPendingTransactions()).toBe(false)
      await expect(run(true)).rejects.toThrow('Cancel')
      await vi.waitFor(() => expect(hasPendingTransactions()).toBe(false))
      expect(apply).not.toHaveBeenCalled()
    },
  )
})
