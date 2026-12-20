import { AnimatePresence } from 'motion/react'
import { useState } from 'react'
import { Check, ChevronRight, Clock3, Minus } from 'lucide-react'
import {
  BottomSheet,
  Card,
  ProgressBar,
  SectionHeader,
  SegmentedProgress,
} from '../../components/ui'
import type { Activity } from '../../domain/activities/models'
import type { PeriodStatistics, RecordEntry } from '../../domain/statistics/statistics'
import { polishDate } from '../calendar/dates'
import { streakText } from '../../utils/streakText'
import { ActivityIcon } from '../planner/ActivityIcons'
import styles from './ActivityStatistics.module.scss'

function Name({ activity }: { activity: Activity }) {
  const fallback =
    activity.type === 'weeklyGoal' || activity.type === 'abstinence' ? activity.type : undefined
  return (
    <h3 className={styles.name}>
      <ActivityIcon id={activity.icon} fallback={fallback} size={18} />
      <span>
        {activity.name}
        {activity.archivedOn && <small>W archiwum</small>}
      </span>
    </h3>
  )
}

function StreakPair({ record: { current, longest, unit } }: { record: RecordEntry }) {
  return (
    <div className={styles.pair}>
      <span>
        Teraz <strong>{current === null ? '—' : streakText(current, unit)}</strong>
      </span>
      <span>
        Rekord <strong>{streakText(longest, unit)}</strong>
      </span>
    </div>
  )
}

export function ActivityStatistics({
  tasks,
  range,
}: Pick<PeriodStatistics, 'tasks'> & { range: string }) {
  const [id, setId] = useState<string>()
  const task = tasks.find((item) => item.activity.id === id)
  return (
    <section>
      <SectionHeader title="Zadania" count={tasks.length} />
      <Card className={styles.list}>
        {tasks.map(({ activity, completed, mandatory, rate }) => (
          <div key={activity.id} className={styles.row}>
            <div className={styles.title}>
              <Name activity={activity} />
              <strong>{rate}%</strong>
              <ChevronRight size={18} aria-hidden="true" />
            </div>
            <div className={styles.bar}>
              <ProgressBar value={completed} max={mandatory} label={activity.name} />
              <span>
                {completed} z {mandatory}
              </span>
            </div>
            <button
              type="button"
              aria-label={'Szczegóły: ' + activity.name}
              aria-haspopup="dialog"
              onClick={(event) => {
                event.currentTarget.focus({ preventScroll: true })
                setId(activity.id)
              }}
            />
          </div>
        ))}
      </Card>
      <AnimatePresence>
        {task && (
          <BottomSheet title={task.activity.name} onClose={() => setId(undefined)}>
            <div className={styles.sheet}>
              <div className={styles.title}>
                <span>{range}</span>
                <strong>{task.rate}%</strong>
              </div>
              <ProgressBar label="Realizacja zadania" value={task.completed} max={task.mandatory} />
              <div className={styles.pair}>
                <span>
                  Wykonane <strong>{task.completed}</strong>
                </span>
                <span>
                  Niewykonane <strong>{task.missed}</strong>
                </span>
                {task.pending > 0 && (
                  <span>
                    Do zrobienia <strong>{task.pending}</strong>
                  </span>
                )}
              </div>
              {task.record && (
                <>
                  <h3>Seria od początku</h3>
                  <StreakPair record={task.record} />
                </>
              )}
              <h3>Ostatnie dni w tym okresie</h3>
              <ul>
                {task.recent.map(({ date, outcome }) => (
                  <li key={date}>
                    <time dateTime={date}>{polishDate(date, 'd MMM yyyy')}</time>
                    {outcome === 'completed' ? (
                      <span>
                        <Check size={16} aria-hidden="true" />
                        Wykonane
                      </span>
                    ) : outcome === 'missed' ? (
                      <span>
                        <Minus size={16} aria-hidden="true" />
                        Niewykonane
                      </span>
                    ) : (
                      <span>
                        <Clock3 size={16} aria-hidden="true" />
                        Do zrobienia
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </BottomSheet>
        )}
      </AnimatePresence>
    </section>
  )
}

export function WeeklyStatistics({ weekly: { goals } }: Pick<PeriodStatistics, 'weekly'>) {
  return (
    <section>
      <SectionHeader title="Cele tygodniowe" count={goals.length} />
      <div className={styles.stack}>
        {goals.map(({ activity, rate, achieved, evaluated, current, record }) => (
          <Card key={activity.id} className={styles.detail}>
            <div className={styles.title}>
              <Name activity={activity} />
              {rate !== null && <strong>{rate}%</strong>}
            </div>
            <p>
              {evaluated
                ? 'Tygodnie z osiągniętym celem: ' + achieved + ' z ' + evaluated
                : 'Brak tygodni do oceny.'}
            </p>
            {current && (
              <>
                <div className={styles.title}>
                  Bieżący tydzień{' '}
                  <strong>
                    {current.count}/{current.target}
                  </strong>
                </div>
                <SegmentedProgress
                  label={'Bieżący tydzień: ' + activity.name}
                  value={current.count}
                  max={current.target}
                />
              </>
            )}
            {record && <StreakPair record={record} />}
          </Card>
        ))}
      </div>
      <p className={styles.note}>Tydzień liczy się w okresie, w którym wypada jego poniedziałek.</p>
    </section>
  )
}

export function Records({ records }: { records: RecordEntry[] }) {
  return (
    <section>
      <SectionHeader title="Serie i rekordy" action="Od początku" />
      <Card className={styles.list}>
        {records.map((record) => (
          <div key={record.activity.id} className={styles.row}>
            <Name activity={record.activity} />
            <StreakPair record={record} />
          </div>
        ))}
      </Card>
    </section>
  )
}

export function HabitStatistics({ habits }: Pick<PeriodStatistics, 'habits'>) {
  return (
    <section>
      <SectionHeader title="Postanowienia" count={habits.length} />
      <div className={styles.stack}>
        {habits.map(({ activity, record, latest, relapses }) => (
          <Card key={activity.id} className={styles.detail}>
            <Name activity={activity} />
            <StreakPair record={record} />
            <div className={styles.title}>
              Resety w wybranym okresie <strong>{relapses}</strong>
            </div>
            <div className={styles.title}>
              Ostatni reset <span>{latest ? polishDate(latest, 'd MMM yyyy') : 'Brak'}</span>
            </div>
            <div className={styles.title}>
              Początek <span>{polishDate(activity.startDate, 'd MMM yyyy')}</span>
            </div>
          </Card>
        ))}
      </div>
    </section>
  )
}
