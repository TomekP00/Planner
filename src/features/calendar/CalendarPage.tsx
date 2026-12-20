import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { CalendarDays, CalendarRange } from 'lucide-react'
import { PageHeader } from '../../components/layout/PageHeader'
import { TodayButton, PeriodSwitcher } from '../../components/ui'
import { useCalendar } from '../../hooks/useCalendar'
import { useToday } from '../../hooks/useToday'
import { localDateKey, parseLocalDate, type LocalDate } from '../../utils/localDate'
import { PlannerBoundary } from '../planner/PlannerFeedback'
import { CalendarGrid } from './CalendarGrid'
import { DateHistory } from './DateHistory'
import { calendarRange, type CalendarView } from './dates'
import styles from './CalendarPage.module.scss'

export function CalendarPage() {
  const today = useToday()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [selection, setSelected] = useState<LocalDate | undefined>(() => {
    const date = params.get('date')
    if (!date) return
    try {
      return localDateKey(parseLocalDate(date))
    } catch {
      return undefined
    }
  })
  const [view, setView] = useState<CalendarView>('month')
  return (
    <>
      <PageHeader title="Kalendarz" action={<TodayButton onClick={() => navigate('/')} />} />
      <PeriodSwitcher<CalendarView>
        label="Widok kalendarza"
        value={view}
        onChange={setView}
        options={[
          {
            value: 'month',
            label: (
              <>
                <CalendarDays size={18} aria-hidden="true" /> Miesiąc
              </>
            ),
          },
          {
            value: 'week',
            label: (
              <>
                <CalendarRange size={18} aria-hidden="true" /> Tydzień
              </>
            ),
          },
        ]}
      />
      <PlannerBoundary>
        <CalendarPeriod
          today={today}
          selected={selection ?? today}
          view={view}
          onSelect={setSelected}
        />
      </PlannerBoundary>
    </>
  )
}

type PeriodProps = {
  today: LocalDate
  selected: LocalDate
  view: CalendarView
  onSelect: (date: LocalDate) => void
}

function CalendarPeriod(props: PeriodProps) {
  const { today, selected, view } = props
  const range = calendarRange(selected, view)
  const data = useCalendar(range.first, range.last, selected, today)
  return (
    <>
      <CalendarGrid {...props} range={range} indicators={data?.indicators} />
      {data ? (
        <DateHistory date={selected} day={data.day} today={today} />
      ) : (
        <p role="status" className={styles.loading}>
          Wczytywanie historii…
        </p>
      )}
    </>
  )
}
