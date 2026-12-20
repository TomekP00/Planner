import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from '../../components/ui'
import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import type { PeriodStatistics } from '../../domain/statistics/statistics'
import { polishDate, rangeLabel } from '../calendar/dates'
import styles from './CompletionTrend.module.scss'

type Trend = PeriodStatistics['trend']
const tick = { fill: 'var(--text-secondary)', fontSize: 12 }
const axisWidth = 40

function tickLabel(bar: Trend['bars'][number], unit: Trend['unit']) {
  if (unit === 'week') {
    const start = polishDate(bar.first, 'd')
    return bar.first === bar.last ? start : start + '–' + polishDate(bar.last, 'd')
  }
  return polishDate(bar.first, unit === 'day' ? 'EEEEEE' : unit === 'year' ? 'yyyy' : 'LLL')
}

// A fixed readout keeps a tapped bar's counts visible without covering the plot.
// Native buttons give empty and zero-height intervals the same hit area as full bars.
export default function CompletionTrend({ trend: { bars, unit } }: { trend: Trend }) {
  const [selected, setSelected] = useState<number>()
  // The range can shrink when the local date moves back, or switch from months to years.
  const index =
    selected !== undefined && selected < bars.length
      ? selected
      : bars.findLastIndex((bar) => bar.rate !== null)
  const data = bars.map((bar, i) => ({
    ...bar,
    tick: tickLabel(bar, unit),
    label: rangeLabel(bar.first, bar.last),
    result:
      bar.rate === null
        ? 'Brak zadań'
        : bar.completed + ' z ' + bar.mandatory + ' · ' + bar.rate + '%',
    fill: i === index ? 'var(--primary-hover)' : 'var(--success)',
  }))
  const active = data[index]!
  return (
    <figure aria-label="Wykonane zadania w kolejnych przedziałach">
      <div className={styles.plot} data-no-swipe="">
        <div aria-hidden="true" className={styles.graph}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart
              data={data}
              margin={{ top: 8, right: 0, left: 0, bottom: 0 }}
              accessibilityLayer={false}
            >
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                tickFormatter={(value) => value + '%'}
                tick={tick}
                width={axisWidth}
                axisLine={false}
                tickLine={false}
              />
              <XAxis
                dataKey="tick"
                tick={tick}
                height={24}
                minTickGap={5}
                axisLine={false}
                tickLine={false}
              />
              <Bar
                dataKey="rate"
                isAnimationActive={false}
                maxBarSize={40}
                radius={[6, 6, 2, 2]}
                fill="var(--primary)"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div
          className={styles.targets}
          style={{ left: axisWidth }}
          role="group"
          aria-label="Wyniki na wykresie"
        >
          {data.map((bar, i) => (
            <button
              key={bar.first}
              type="button"
              onClick={() => setSelected(i)}
              onFocus={() => setSelected(i)}
              aria-pressed={i === index}
              aria-label={bar.label + ', ' + bar.result}
            >
              {bar.rate === 0 && <span aria-hidden="true" />}
            </button>
          ))}
        </div>
      </div>
      <figcaption className={styles.tooltip}>
        <IconButton
          icon={ChevronLeft}
          label="Poprzedni wynik na wykresie"
          disabled={index === 0}
          onClick={() => setSelected(index - 1)}
        />
        <div role="status">
          <span>{active.label}</span>
          <strong>{active.result}</strong>
        </div>
        <IconButton
          icon={ChevronRight}
          label="Następny wynik na wykresie"
          disabled={index === data.length - 1}
          onClick={() => setSelected(index + 1)}
        />
      </figcaption>
    </figure>
  )
}
