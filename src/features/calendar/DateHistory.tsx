import { useState } from 'react'
import { CalendarMinus, Check, RotateCcw, Undo2 } from 'lucide-react'
import { Card, IconButton, ProgressBar, SectionHeader } from '../../components/ui'
import type { CalendarDay } from '../../domain/activities/calendar'
import type { LocalDate } from '../../utils/localDate'
import { days } from '../../utils/streakText'
import { Task, WeeklyGoalSummary } from '../planner/Activities'
import { ActivityIcon } from '../planner/ActivityIcons'
import { RelapseDialog } from '../planner/ActivityMenu'
import { PlannerNotice, SkippedTasks } from '../planner/PlannerFeedback'
import { useActivityActions, useNotice } from '../planner/useActivityActions'
import { polishDate, weekdayNames } from './dates'
import styles from './DateHistory.module.scss'

type HistoryProps = {
  day: CalendarDay
  date: LocalDate
  today: LocalDate
}

function DaySummary({ day, date, today }: HistoryProps) {
  const { mandatory, completed, percentage } = day.progress
  const future = date > today
  const empty = day.empty
    ? 'Dodaj pierwszą aktywność w widoku „Dzisiaj”.'
    : day.beforeStart
      ? 'Ten dzień poprzedza pierwszą aktywność.'
      : 'Brak zaplanowanych zadań na ten dzień.'
  return (
    <Card className={styles.summary} aria-live="polite">
      <div>
        <span>{date === today ? 'Dzisiaj' : future ? 'Plan dnia' : 'Miniony dzień'}</span>
        <h2>
          <time dateTime={date}>{polishDate(date)}</time>
        </h2>
      </div>
      {!mandatory ? (
        <p>{empty}</p>
      ) : future ? (
        <p>Zaplanowane zadania: {mandatory}</p>
      ) : (
        <>
          <strong>{percentage}%</strong>
          <ProgressBar label="Postęp dnia" value={completed} max={mandatory} />
          <p>
            Wykonano {completed} z {mandatory}
          </p>
        </>
      )}
    </Card>
  )
}

type Actions = ReturnType<typeof useActivityActions>

function Tasks({
  items,
  title,
  date,
  today,
  done = false,
  actions,
}: Pick<HistoryProps, 'date' | 'today'> & {
  items: CalendarDay['pending']
  title: string
  done?: boolean
  actions: Actions
}) {
  if (!items.length) return null
  return (
    <section>
      <SectionHeader title={title} count={items.length} />
      <Card className={styles.tasks}>
        <ul>
          {items.map((activity) => {
            const { id, name } = activity
            return (
              <li key={id}>
                <Task
                  done={done}
                  activity={activity}
                  disabled={date > today || actions.busy.has(id)}
                  onToggle={() => actions.complete(id, date, done)}
                />
                <IconButton
                  icon={CalendarMinus}
                  label={`Pomiń tylko ten dzień: ${name}`}
                  size={19}
                  disabled={actions.busy.has(id)}
                  onClick={() => actions.skip(id, date)}
                />
              </li>
            )
          })}
        </ul>
      </Card>
    </section>
  )
}

const periods = {
  ongoing: 'Bieżący tydzień',
  finished: 'Zakończony tydzień',
  future: 'Przyszły tydzień',
}

type GoalDate = CalendarDay['weeklyGoals'][number]['days'][number]

function goalDateLabel({ active, done, date }: GoalDate, today: LocalDate) {
  if (!active) return 'poza planem'
  if (done) return 'wykonano'
  return date > today ? 'zaplanowano' : 'bez wykonania'
}

function WeeklyHistory({ date, today, day, actions }: HistoryProps & { actions: Actions }) {
  if (!day.weeklyGoals.length) return null
  return (
    <section>
      <SectionHeader title="Cele tygodniowe" action={periods[day.week]} />
      {day.weeklyGoals.map((goal) => {
        const { id, name } = goal.activity
        const selected = goal.days.find((item) => item.date === date)!
        const result = goal.progress.achieved
          ? 'Cel osiągnięty'
          : day.week === 'finished'
            ? 'Cel nieosiągnięty'
            : day.week === 'ongoing'
              ? 'W trakcie'
              : 'Zaplanowano'
        const state = goalDateLabel(selected, today)
        return (
          <Card key={id} className={styles.goal}>
            <div className={styles.row}>
              <WeeklyGoalSummary goal={goal} />
            </div>
            <div className={styles.weekResult}>
              <strong>{result}</strong>
              <span>
                {polishDate(date, 'd MMMM')} · {state}
              </span>
            </div>
            <div className={styles.strip} role="group" aria-label={`Wykonania w tygodniu: ${name}`}>
              {goal.days.map((item, index) => {
                const { date: key, done, active } = item
                return (
                  <button
                    type="button"
                    key={key}
                    aria-pressed={done}
                    aria-current={key === date ? 'date' : undefined}
                    aria-label={`${polishDate(key)}, ${goalDateLabel(item, today)}`}
                    disabled={!active || key > today || actions.busy.has(id)}
                    onClick={() => actions.complete(id, key, done)}
                  >
                    {weekdayNames[index]}
                    <span>
                      {Number(key.slice(-2))}
                      {done && <Check size={12} strokeWidth={3} aria-hidden="true" />}
                    </span>
                  </button>
                )
              })}
            </div>
          </Card>
        )
      })}
    </section>
  )
}

function HabitHistory({
  day,
  date,
  actions,
}: Pick<HistoryProps, 'day' | 'date'> & { actions: Actions }) {
  const [confirming, setConfirming] = useState<{ id: string; undo: boolean }>()
  if (!day.habits.length) return null
  return (
    <section>
      <SectionHeader title="Moje postanowienia" />
      {day.habits.map(({ activity, current, relapsedOnDate }) => {
        const { id, name, icon } = activity
        return (
          <Card key={id} className={styles.habit}>
            <span className={styles.symbol}>
              <ActivityIcon id={icon} fallback="abstinence" />
            </span>
            <div>
              <h3>{name}</h3>
              {current === undefined ? (
                <p>Zaplanowane</p>
              ) : (
                <p>
                  <strong>{days(current)}</strong> · {relapsedOnDate ? 'Reset serii' : 'Bez resetu'}
                </p>
              )}
            </div>
            {current !== undefined && (
              <IconButton
                icon={relapsedOnDate ? Undo2 : RotateCcw}
                aria-haspopup="dialog"
                label={`${relapsedOnDate ? 'Cofnij reset serii' : 'Zresetuj serię'}: ${name}`}
                disabled={actions.busy.has(id)}
                onClick={(event) => {
                  event.currentTarget.focus({ preventScroll: true })
                  setConfirming({ id, undo: relapsedOnDate })
                }}
              />
            )}
            {confirming?.id === id && (
              <RelapseDialog
                activity={activity}
                date={date}
                undo={confirming.undo}
                run={actions.run}
                busy={actions.busy.has(id)}
                onClose={() => setConfirming(undefined)}
              />
            )}
          </Card>
        )
      })}
    </section>
  )
}

export function DateHistory(props: HistoryProps) {
  const { date, today, day } = props
  const [notice, notify] = useNotice()
  const actions = useActivityActions(notify)
  const pendingTitle = date > today ? 'Zaplanowane' : date < today ? 'Niewykonane' : 'Do wykonania'
  return (
    <div className={styles.history}>
      <DaySummary {...props} />
      <Tasks title={pendingTitle} items={day.pending} date={date} today={today} actions={actions} />
      <Tasks
        title="Wykonane"
        done
        items={day.completed}
        date={date}
        today={today}
        actions={actions}
      />
      <SkippedTasks skipped={day.skipped} date={date} {...actions} />
      <WeeklyHistory {...props} actions={actions} />
      <HabitHistory key={date} date={date} day={day} actions={actions} />
      <PlannerNotice notice={notice} />
    </div>
  )
}
