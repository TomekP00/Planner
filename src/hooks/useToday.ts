import { useEffect, useState } from 'react'
import { startOfTomorrow } from 'date-fns'
import { localDateKey } from '../utils/localDate'

export function useToday() {
  // Keep the observed date key. Reformatting an old Date after travel would
  // reinterpret it in the new time zone and could hide the date change.
  const [today, setToday] = useState(() => localDateKey(new Date()))

  useEffect(() => {
    let timer: number
    function refresh() {
      window.clearTimeout(timer)
      if (document.visibilityState === 'hidden') return
      setToday(localDateKey(new Date()))
      timer = window.setTimeout(refresh, Math.max(1, startOfTomorrow().getTime() - Date.now()))
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [])

  return today
}
