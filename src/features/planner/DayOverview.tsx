import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CalendarDays } from 'lucide-react'
import { startOfTomorrow } from 'date-fns'
import type { LocalDate } from '../../utils/localDate'
import { PageHeader } from '../../components/layout/AppShell'
import { Card, ProgressBar } from '../../components/ui'
import { currentWeek, localDateKey } from './week'
import styles from './DayOverview.module.scss'

export function useToday() {
  const [today, setToday] = useState(() => new Date())

  useEffect(() => {
    const refresh = () => setToday(new Date())
    const timer = window.setTimeout(refresh, startOfTomorrow().getTime() - Date.now())
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [today])

  return today
}

type WeekProps = {
  today: Date
  selected: LocalDate
  onSelect: (date: LocalDate) => void
}

export function WeekHeader({ today, selected, onSelect }: WeekProps) {
  const days = currentWeek(today)
  const day = days.find((item) => item.key === selected)

  return (
    <>
      <PageHeader
        title="Mój dzień."
        eyebrow={<time dateTime={selected}>{day?.fullName}</time>}
        action={
          <Link className={styles.calendar} to="/calendar" aria-label="Otwórz kalendarz">
            <CalendarDays size={22} aria-hidden="true" />
          </Link>
        }
      />
      <div role="group" aria-label="Bieżący tydzień" className={styles.week}>
        {days.map(({ key, number, label, fullName }) => (
          <button
            key={key}
            type="button"
            aria-label={fullName}
            aria-current={key === localDateKey(today) ? 'date' : undefined}
            aria-pressed={key === selected}
            onClick={() => onSelect(key)}
          >
            {label}
            <strong>{number}</strong>
          </button>
        ))}
      </div>
    </>
  )
}

export function DailyProgress({ done, total }: { done: number; total: number }) {
  return (
    <Card className={styles.progress}>
      <div className={styles.info}>
        <h2>Postęp dnia</h2>
        <strong>{Math.round((done / total) * 100)}%</strong>
        <ProgressBar label="Postęp dnia" value={done} max={total} />
        <p aria-live="polite">
          {done} z {total} zadań wykonanych
        </p>
      </div>
    </Card>
  )
}
