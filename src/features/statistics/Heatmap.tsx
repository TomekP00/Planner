import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { Card, IconButton, SectionHeader } from '../../components/ui'
import { heatmap, type HeatmapWeeks } from '../../domain/statistics/heatmap'
import type { DailySummaries } from '../../domain/statistics/statistics'
import { type LocalDate } from '../../utils/localDate'
import { polishDate, weekdayNames } from '../calendar/dates'
import styles from './Heatmap.module.scss'

const legend = {
  neutral: 'Bez oceny',
  missed: '0%',
  low: '1–49%',
  medium: '50–74%',
  high: '75–99%',
  complete: '100%',
}
const offsets: Record<string, number> = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }

export const Heatmap = memo(function Heatmap({
  days,
  today,
}: {
  days: DailySummaries
  today: LocalDate
}) {
  const [weeks, setWeeks] = useState<HeatmapWeeks>(20)
  const [selected, setSelected] = useState<LocalDate>()
  const grid = useRef<HTMLDivElement>(null)
  const cells = useMemo(
    () =>
      heatmap(days, today, weeks).map((cell) => {
        const { day, date } = cell
        const label = polishDate(date)
        const result =
          date > today
            ? 'Przyszły dzień'
            : day
              ? 'Wykonano ' + day.completed + ' z ' + day.mandatory + ' · ' + day.rate + '%'
              : 'Brak zaplanowanych zadań'
        return { ...cell, label, result }
      }),
    [days, today, weeks],
  )
  const index = cells.findIndex((cell) => cell.date === (selected ?? today))
  const active = cells[index] ?? cells.find((cell) => cell.date === today)!

  useLayoutEffect(() => {
    const scroller = grid.current
    const target = scroller?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
    if (!scroller || !target) return
    const left = target.offsetLeft
    if (left < scroller.scrollLeft) scroller.scrollLeft = left
    if (left + target.offsetWidth > scroller.scrollLeft + scroller.clientWidth)
      scroller.scrollLeft = left + target.offsetWidth - scroller.clientWidth
    if (active.date === today) scroller.scrollLeft = scroller.scrollWidth
  }, [active.date, today, weeks])

  function select(index: number, focus = false) {
    const cell = cells[index]
    if (!cell || cell.date > today) return
    setSelected(cell.date)
    if (focus) grid.current?.querySelectorAll('button')[index]?.focus({ preventScroll: true })
  }

  return (
    <section>
      <SectionHeader
        title="Mapa aktywności"
        action={
          <button
            type="button"
            className={styles.toggle}
            onClick={() => {
              setSelected(undefined)
              setWeeks(weeks === 20 ? 52 : 20)
            }}
          >
            Pokaż {weeks === 20 ? '52 tygodnie' : '20 tygodni'}
          </button>
        }
      />
      <Card className={styles.map}>
        <p>Ostatnie {weeks === 20 ? '20 tygodni' : '52 tygodnie'} · realizacja zadań</p>
        <div className={styles.calendar}>
          <div className={styles.weekdays} aria-hidden="true">
            {weekdayNames.map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>
          <div ref={grid} className={styles.scroll} data-no-swipe="">
            <div
              className={styles.grid}
              style={{ gridTemplateColumns: 'repeat(' + weeks + ',minmax(0,1fr))' }}
              data-weeks={weeks}
              role="group"
              aria-label="Dni na mapie aktywności"
            >
              {cells.map(
                ({ date }, i) =>
                  date.endsWith('-01') &&
                  i < (weeks - 1) * 7 && (
                    <span
                      key={date}
                      style={{ gridColumn: Math.floor(i / 7) + 1, gridRow: 1 }}
                      aria-hidden="true"
                    >
                      {polishDate(date, 'LLL')}
                    </span>
                  ),
              )}
              {cells.map(({ date, label, result, state }, i) => (
                <button
                  key={date}
                  style={{ gridColumn: Math.floor(i / 7) + 1, gridRow: (i % 7) + 2 }}
                  type="button"
                  aria-label={label + ', ' + result}
                  disabled={date > today}
                  data-state={state}
                  aria-pressed={date === active.date}
                  aria-current={date === today ? 'date' : undefined}
                  tabIndex={date === active.date ? 0 : -1}
                  onClick={() => select(i)}
                  onKeyDown={(event) => {
                    const offset = offsets[event.key]
                    if (!offset) return
                    event.preventDefault()
                    select(i + offset, true)
                  }}
                />
              ))}
            </div>
          </div>
        </div>
        <ul className={styles.legend} aria-label="Poziomy realizacji">
          {Object.entries(legend).map(([state, label]) => (
            <li key={state}>
              <span data-state={state} />
              {label}
            </li>
          ))}
        </ul>
        <div className={styles.summary}>
          <IconButton
            label="Poprzedni dzień"
            icon={ChevronLeft}
            onClick={() => select(index - 1)}
            disabled={index <= 0}
          />
          <div aria-live="polite">
            <time dateTime={active.date}>{active.label}</time>
            <p>{active.result}</p>
            {active.day?.pending ? <p>Dzień jeszcze trwa</p> : null}
          </div>
          <IconButton
            label="Następny dzień"
            icon={ChevronRight}
            onClick={() => select(index + 1)}
            disabled={active.date === today}
          />
        </div>
        <Link to={'/calendar?date=' + active.date} className={styles.link}>
          <CalendarDays size={16} aria-hidden="true" />
          Otwórz w kalendarzu
        </Link>
      </Card>
    </section>
  )
})
