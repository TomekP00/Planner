import { Link } from 'react-router'
import { CalendarDays } from 'lucide-react'
import type { dailyProgress } from '../../domain/activities/progress'
import type { LocalDate } from '../../utils/localDate'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card, ProgressBar } from '../../components/ui'
import { currentWeek, localDateKey } from './week'
import styles from './DayOverview.module.scss'

type WeekProps = {
  today: Date
  selected: LocalDate
  onSelect: (date: LocalDate) => void
}

export function WeekHeader({ today, selected, onSelect }: WeekProps) {
  const current = localDateKey(today)
  const days = currentWeek(today)
  const day = days.find((item) => item.key === selected)

  return (
    <>
      <PageHeader
        title={
          current === selected ? 'Mój dzień.' : selected < current ? 'Miniony dzień.' : 'Plan dnia.'
        }
        eyebrow={<time dateTime={selected}>{day?.fullName}</time>}
        action={
          selected !== current ? (
            <button type="button" className={styles.today} onClick={() => onSelect(current)}>
              Dzisiaj
            </button>
          ) : (
            <Link className={styles.calendar} to="/calendar" aria-label="Otwórz kalendarz">
              <CalendarDays size={22} aria-hidden="true" />
            </Link>
          )
        }
      />
      <div role="group" aria-label="Bieżący tydzień" className={styles.week}>
        {days.map(({ key, number, label, fullName }) => (
          <button
            key={key}
            type="button"
            aria-description={fullName}
            aria-current={key === current ? 'date' : undefined}
            aria-pressed={key === selected}
            onClick={() => onSelect(key)}
          >
            {label} <strong>{number}</strong>
          </button>
        ))}
      </div>
    </>
  )
}

export function DailyProgress({
  completed,
  mandatory,
  percentage,
}: ReturnType<typeof dailyProgress>) {
  return (
    <Card className={styles.progress}>
      <div className={styles.info}>
        <h2>Postęp dnia</h2>
        {mandatory > 0 ? (
          <>
            <strong>{percentage}%</strong>
            <ProgressBar label="Postęp dnia" value={completed} max={mandatory} />
            <p aria-live="polite">
              {mandatory === 1
                ? `Wykonano ${completed} z 1`
                : `${completed} z ${mandatory} zadań wykonanych`}
            </p>
          </>
        ) : (
          <p>Brak zaplanowanych zadań na ten dzień.</p>
        )}
      </div>
    </Card>
  )
}
