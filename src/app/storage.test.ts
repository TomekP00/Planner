import { expect, it, vi } from 'vitest'
import { persistence, storageEstimate } from './storage'

it('reports unsupported APIs and handles failures independently', async () => {
  expect(await storageEstimate()).toEqual({ status: 'unsupported' })
  expect(await persistence()).toBe('unsupported')
  expect(await persistence(undefined, true)).toBe('unsupported')
  const fail = vi.fn().mockRejectedValue(new Error('Unavailable'))
  const storage = { estimate: fail, persist: fail, persisted: fail } as unknown as StorageManager
  expect(await storageEstimate(storage)).toEqual({ status: 'failed' })
  expect(await persistence(storage)).toBe('failed')
  expect(await persistence(storage, true)).toBe('failed')
})

it('only requests persistence on demand, distinguishing denial, grant and existing status', async () => {
  const persist = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true)
  const persisted = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true)
  const estimate = vi.fn().mockResolvedValue({ usage: 42, quota: 100 })
  const storage = { estimate, persist, persisted } as unknown as StorageManager
  expect(await storageEstimate(storage)).toEqual({ status: 'available', usage: 42, quota: 100 })
  expect(await persistence(storage)).toBe('notGranted')
  expect(await persistence(storage)).toBe('granted')
  expect(persist).not.toHaveBeenCalled()
  expect(await persistence(storage, true)).toBe('denied')
  expect(await persistence(storage, true)).toBe('granted')
})
