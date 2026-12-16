import { useEffect, useState, useRef } from 'react'
import { ArchiveDateError } from '../../database/repositories/activities'
import { markCompleted, removeCompletion } from '../../database/repositories/history'
import { setOccurrenceException } from '../../database/repositories/schedules'
import type { LocalDate } from '../../utils/localDate'

export type Notice = { message: string; error?: boolean }

export function useNotice() {
  const [notice, setNotice] = useState<Notice>()

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(undefined), notice.error ? 5500 : 2400)
    return () => clearTimeout(timer)
  }, [notice])
  return [notice, setNotice] as const
}

export function useActivityActions(notify: (notice: Notice) => void) {
  const locks = useRef(new Set<string>())
  const [busy, setBusy] = useState(new Set<string>())

  async function run(id: string, operation: () => Promise<unknown>, message?: string) {
    if (locks.current.has(id)) return false
    locks.current.add(id)
    setBusy(new Set(locks.current))
    try {
      await operation()
      if (message) notify({ message })
      return true
    } catch (error) {
      const message =
        error instanceof ArchiveDateError
          ? 'Data na urządzeniu jest wcześniejsza niż zapisane zdarzenia. Sprawdź datę i strefę czasową.'
          : 'Nie udało się wykonać operacji. Spróbuj ponownie.'
      notify({ message, error: true })
      return false
    } finally {
      locks.current.delete(id)
      setBusy(new Set(locks.current))
    }
  }

  function complete(id: string, date: LocalDate, done: boolean) {
    return run(id, () => (done ? removeCompletion(id, date) : markCompleted(id, date)))
  }
  function skip(id: string, date: LocalDate) {
    return run(
      id,
      () => setOccurrenceException(id, date, { kind: 'skip' }),
      'Pominięto zadanie w wybranym dniu.',
    )
  }
  return { run, busy, complete, skip }
}
