import { lazy, Suspense, useState } from 'react'
import {
  ChartNoAxesColumn,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleMinus,
  Flame,
  Target,
  type LucideIcon,
} from 'lucide-react'
import { ChunkBoundary } from '../../components/layout/ChunkBoundary'
import { PageHeader } from '../../components/layout/PageHeader'
import {
  Card,
  EmptyState,
  IconButton,
  SectionHeader,
  TodayButton,
  PeriodSwitcher,
} from '../../components/ui'
import { adjacentPeriod, type Period } from '../../domain/statistics/periods'
import type { PeriodStatistics, StatisticsHistory } from '../../domain/statistics/statistics'
import { useStatistics } from '../../hooks/useStatistics'
import { useToday } from '../../hooks/useToday'
import type { LocalDate } from '../../utils/localDate'
import { rangeLabel } from '../calendar/dates'
import { PlannerBoundary } from '../planner/PlannerFeedback'
import { days } from '../../utils/streakText'
import {
  ActivityStatistics,
  WeeklyStatistics,
  Records,
  HabitStatistics,
} from './ActivityStatistics'
import { Heatmap } from './Heatmap'
import styles from './StatisticsPage.module.scss'

const CompletionTrend = lazy(() => import('./CompletionTrend'))
const periods = [
  { value: 'week', label: 'Tydzień' },
  { value: 'month', label: 'Miesiąc' },
  { value: 'year', label: 'Rok' },
  { value: 'all', label: 'Wszystko' },
] as const
const units = { day: 'Dziennie', week: 'Tygodniowo', month: 'Miesięcznie', year: 'Rocznie' }

export function StatisticsPage() {
  const today = useToday()
  const [period, setPeriod] = useState<Period>('month')
  const [anchor, setAnchor] = useState<LocalDate>()
  return (
    <>
      <PageHeader
        title="Statystyki."
        action={<TodayButton onClick={() => setAnchor(undefined)} />}
      />
      <PeriodSwitcher
        label="Okres statystyk"
        value={period}
        options={periods}
        onChange={(next) => {
          if (next === period) return
          setPeriod(next)
          setAnchor(undefined)
        }}
      />
      <PlannerBoundary>
        <StatisticsContent
          period={period}
          today={today}
          anchor={anchor ?? today}
          navigate={setAnchor}
        />
      </PlannerBoundary>
    </>
  )
}

type Selection = {
  today: LocalDate
  period: Period
  anchor: LocalDate
  navigate: (anchor?: LocalDate) => void
}

function StatisticsContent({ period, today, anchor, navigate }: Selection) {
  const data = useStatistics(today, period, anchor)
  if (!data)
    return (
      <p role="status" className={styles.message}>
        Wczytywanie statystyk…
      </p>
    )
  const { history, stats } = data
  if (history.empty)
    return (
      <EmptyState icon={ChartNoAxesColumn} title="Nie masz jeszcze aktywności.">
        Twoje statystyki pojawią się po dodaniu pierwszej aktywności.
      </EmptyState>
    )
  const {
    range: { first, last },
    overall,
    trend,
  } = stats
  const label = rangeLabel(first, last)
  const next = adjacentPeriod(period, first, 1)
  const current = last === today
  const showTrend = overall.missed + overall.completed > 0
  return (
    <div className={styles.sections}>
      <section aria-label="Podsumowanie">
        <div className={styles.range}>
          {period !== 'all' && (
            <IconButton
              icon={ChevronLeft}
              label="Poprzedni okres"
              onClick={() => navigate(adjacentPeriod(period, first, -1))}
            />
          )}
          <h2 aria-live="polite">{label}</h2>
          {period !== 'all' && (
            <IconButton
              icon={ChevronRight}
              label="Następny okres"
              disabled={current}
              onClick={() => navigate(adjacentPeriod(period, next, 1) > today ? undefined : next)}
            />
          )}
        </div>
        {overall.rate !== null ? (
          <Card className={styles.overview}>
            <div>
              <h3>Realizacja zadań</h3>
              <p>
                Wykonano {overall.completed} z {overall.mandatory}
              </p>
              <span>
                {overall.pending > 0
                  ? 'Dziś do wykonania: ' + overall.pending
                  : current
                    ? 'Dzień jeszcze trwa'
                    : 'Zakończony okres'}
              </span>
            </div>
            <div
              className={styles.ring}
              role="progressbar"
              aria-label="Realizacja zadań"
              aria-valuenow={overall.rate}
            >
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="44" />
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  pathLength="100"
                  strokeDasharray={overall.rate + ' 100'}
                />
              </svg>
              <strong>{overall.rate}%</strong>
            </div>
          </Card>
        ) : history.tasks.length || (!stats.weekly.goals.length && !stats.habits.length) ? (
          <Card className={styles.message}>Brak zaplanowanych zadań w tym okresie.</Card>
        ) : null}
        <Metrics stats={stats} history={history} />
      </section>
      {showTrend && (
        <section>
          <SectionHeader title="Realizacja w czasie" action={units[trend.unit]} />
          <Card className={styles.chart}>
            <ChunkBoundary>
              <Suspense fallback={<p role="status">Wczytywanie wykresu…</p>}>
                <CompletionTrend key={period + first} trend={trend} />
              </Suspense>
            </ChunkBoundary>
          </Card>
        </section>
      )}
      {history.days.size > 0 && <Heatmap days={history.days} today={today} />}
      {stats.tasks.length > 0 && <ActivityStatistics tasks={stats.tasks} range={label} />}
      {stats.weekly.goals.length > 0 && <WeeklyStatistics weekly={stats.weekly} />}
      {history.records.length > 0 && <Records records={history.records} />}
      {stats.habits.length > 0 && <HabitStatistics habits={stats.habits} />}
    </div>
  )
}

function Metrics({
  stats: { overall, weekly },
  history,
}: {
  stats: PeriodStatistics
  history: StatisticsHistory
}) {
  const { longestDaily } = history
  return (
    <div className={styles.metrics}>
      {overall.mandatory > 0 && (
        <>
          <Metric icon={CircleCheck} title="Wykonane zadania" value={overall.completed} />
          <Metric
            icon={CircleMinus}
            title="Niewykonane zadania"
            value={overall.missed}
            tone="missed"
          />
        </>
      )}
      {weekly.goals.length > 0 && (
        <Metric
          icon={Target}
          title="Cele tygodniowe"
          tone="weekly"
          value={weekly.evaluated ? weekly.achieved + ' z ' + weekly.evaluated : 'Brak ocen'}
          note={weekly.evaluated ? 'Osiągnięte z ocenionych' : undefined}
        />
      )}
      {longestDaily !== null && (
        <Metric
          icon={Flame}
          title="Najdłuższa seria"
          value={days(longestDaily)}
          tone="record"
          note="Codzienne · od początku"
        />
      )}
    </div>
  )
}

function Metric({
  icon: Icon,
  title,
  value,
  tone,
  note,
}: {
  icon: LucideIcon
  title: string
  value: string | number
  tone?: string
  note?: string
}) {
  return (
    <Card className={styles.metric} data-tone={tone}>
      <h3>{title}</h3>
      <div>
        <span>
          <Icon size={18} aria-hidden="true" />
        </span>
        <strong>{value}</strong>
      </div>
      {note && <small>{note}</small>}
    </Card>
  )
}
