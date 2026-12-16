import { useLayoutEffect, useMemo, useRef } from 'react'
import { Check, ChevronLeft, ChevronRight, Minus, X, Equal } from 'lucide-react'
import { Card, IconButton } from '../../components/ui'
import type { DayStatus, calendarIndicators } from '../../domain/activities/calendar'
import { shiftDate, type LocalDate } from '../../utils/localDate'
import {
  keyboardDate,
  movePeriod,
  polishDate,
  weekdayNames,
  type CalendarView,
  type calendarRange,
} from './dates'
import styles from './CalendarPage.module.scss'

const states = {
  complete: { label: '100%', icon: Check },
  half: { label: '50-99%', icon: Equal },
  partial: { label: '1-49%', icon: Minus },
  missed: { label: '0% w minione dni', icon: X },
  neutral: { label: 'Bez oceny', icon: null },
} as const

function StatusMark({ status }: { status: DayStatus }) {
  const Icon = states[status].icon
  return Icon && <Icon aria-hidden="true" size={12} strokeWidth={3} />
}

type GridProps = {
  view: CalendarView
  range: ReturnType<typeof calendarRange>
  selected: LocalDate
  today: LocalDate
  indicators?: ReturnType<typeof calendarIndicators>
  onSelect: (date: LocalDate) => void
}

function resultLabel(date: LocalDate, today: LocalDate, indicators: GridProps['indicators']) {
  const item = indicators?.get(date)
  if (!item) return ''
  const { mandatory, completed, percentage } = item.progress
  if (!mandatory) return 'Brak zadań'
  if (date > today) return 'Zaplanowano ' + mandatory
  if (item.status === 'missed') return 'Niewykonane, 0 z ' + mandatory
  return `Wykonano ${completed} z ${mandatory}, ${percentage}%`
}

export function CalendarGrid({ view, range, selected, today, indicators, onSelect }: GridProps) {
  const { first, last, label } = range
  const month = view === 'month'
  const dates = useMemo(() => {
    const list = []
    for (let key = first; key <= last; key = shiftDate(key, 1)) {
      list.push({ key, number: Number(key.slice(-2)), title: polishDate(key) })
    }
    return list
  }, [first, last])
  const active = useRef<HTMLButtonElement>(null)
  const keyboard = useRef(false)
  useLayoutEffect(() => {
    if (keyboard.current) active.current?.focus()
    keyboard.current = false
  }, [selected])

  return (
    <Card className={styles.calendar}>
      <div className={styles.period}>
        <IconButton
          icon={ChevronLeft}
          label={month ? 'Poprzedni miesiąc' : 'Poprzedni tydzień'}
          onClick={() => onSelect(movePeriod(selected, view, -1))}
        />
        <h2 aria-live="polite">{label}</h2>
        <IconButton
          icon={ChevronRight}
          label={month ? 'Następny miesiąc' : 'Następny tydzień'}
          onClick={() => onSelect(movePeriod(selected, view, 1))}
        />
      </div>
      <div role="group" aria-label="Dni kalendarza" className={styles.grid} aria-busy={!indicators}>
        {weekdayNames.map((name) => (
          <span key={name} aria-hidden="true">
            {name}
          </span>
        ))}
        {dates.map(({ key, number, title }) => {
          const chosen = selected === key
          const current = today === key
          const status = indicators?.get(key)?.status ?? 'neutral'
          return (
            <button
              key={key}
              type="button"
              ref={chosen ? active : null}
              aria-label={[title, current ? 'Dzisiaj' : '', resultLabel(key, today, indicators)]
                .filter(Boolean)
                .join(', ')}
              aria-pressed={chosen}
              tabIndex={chosen ? 0 : -1}
              aria-current={current ? 'date' : undefined}
              data-status={status}
              data-outside={month && key.slice(0, 7) !== selected.slice(0, 7)}
              onClick={() => onSelect(key)}
              onKeyDown={(event) => {
                if (event.ctrlKey || event.altKey || event.metaKey) return
                const next = keyboardDate(key, event.key, view)
                if (!next) return
                event.preventDefault()
                keyboard.current = next !== key
                onSelect(next)
              }}
            >
              <span>
                {number}
                <StatusMark status={status} />
              </span>
            </button>
          )
        })}
      </div>
      <ul className={styles.legend} aria-label="Legenda">
        {(Object.keys(states) as DayStatus[]).map((status) => (
          <li key={status}>
            <span data-status={status}>
              <StatusMark status={status} />
            </span>
            {states[status].label}
          </li>
        ))}
        <li>
          <span className={styles.current} />
          Dzisiaj
        </li>
      </ul>
    </Card>
  )
}
