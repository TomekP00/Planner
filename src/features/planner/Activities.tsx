import { Check, CircleCheck, Ellipsis, Flame, Plus, RotateCcw, Trophy } from 'lucide-react'
import { Checkbox, IconButton, SegmentedProgress } from '../../components/ui'
import type { dayView } from '../../domain/activities/dayView'
import type { Activity } from '../../domain/activities/models'
import { useActivityStreak } from '../../hooks/usePlanner'
import { days, streakText } from '../../utils/streakText'
import type { LocalDate } from '../../utils/localDate'
import { ActivityIcon } from './ActivityIcons'
import styles from './Activities.module.scss'

type Day = ReturnType<typeof dayView>

type ItemActions = {
  reference: LocalDate
  disabled: boolean
  onMenu: () => void
}

type PositiveActions = ItemActions & { onToggle: () => void }

function Streak({ activity, reference }: { activity: Activity; reference: LocalDate }) {
  const streak = useActivityStreak(activity.id, reference)
  if (!streak) return null
  const { current } = streak
  const weekly = activity.type === 'weeklyGoal'
  return (
    <span
      className={styles.streak}
      aria-label={`Seria: ${streakText(current, streak.unit)}`}
      role="img"
    >
      <Flame size={16} aria-hidden="true" />
      {current}
      {weekly && ' tyg.'}
    </span>
  )
}

function Options({ name, onMenu }: { name: string; onMenu: () => void }) {
  return (
    <IconButton
      icon={Ellipsis}
      aria-haspopup="dialog"
      label={`Opcje: ${name}`}
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true })
        onMenu()
      }}
    />
  )
}

export function Task({
  activity,
  done,
  reference,
  disabled,
  onToggle,
  onMenu,
}: {
  activity: Activity
  done: boolean
  disabled: boolean
  onToggle: () => void
  reference?: LocalDate
  onMenu?: () => void
}) {
  const { name, description, icon, trackStreak } = activity
  return (
    <>
      <Checkbox
        checked={done}
        onChange={onToggle}
        disabled={disabled}
        aria-label={name}
        label={
          <>
            <span className={styles.name} data-done={done}>
              {icon && <ActivityIcon id={icon} size={16} />}
              {name}
            </span>
            {description && <span className={styles.description}>{description}</span>}
          </>
        }
      />
      {trackStreak && reference && <Streak activity={activity} reference={reference} />}
      {onMenu && <Options name={name} onMenu={onMenu} />}
    </>
  )
}

export function WeeklyGoal({
  goal,
  reference,
  onMenu,
  disabled,
  onToggle,
}: PositiveActions & { goal: Day['weeklyGoals'][number] }) {
  const {
    activity: { name },
    completedOnDate,
  } = goal
  return (
    <>
      <WeeklyGoalSummary goal={goal} reference={reference} />
      <IconButton
        className={styles.add}
        icon={completedOnDate ? Check : Plus}
        label={`Wykonano w wybranym dniu: ${name}`}
        aria-pressed={completedOnDate}
        disabled={disabled}
        onClick={onToggle}
      />
      <Options name={name} onMenu={onMenu} />
    </>
  )
}

export function WeeklyGoalSummary({
  goal,
  reference,
}: {
  goal: Day['weeklyGoals'][number]
  reference?: LocalDate
}) {
  const { activity, progress } = goal
  const { count, target, achieved } = progress
  const { name, icon, trackStreak } = activity
  return (
    <>
      <span className={styles.symbol}>
        <ActivityIcon id={icon} fallback="weeklyGoal" />
      </span>
      <div className={styles.details}>
        <div className={styles.goalName}>
          <h3>{name}</h3>
          <span className={styles.count} aria-live="polite">
            {achieved && <CircleCheck size={16} aria-label="Cel osiągnięty" role="img" />}
            {count}/{target}
          </span>
        </div>
        <SegmentedProgress label={name} value={count} max={target} />
        {trackStreak && reference && <Streak activity={activity} reference={reference} />}
      </div>
    </>
  )
}

export function AbstinenceCard({
  habit,
  onMenu,
  disabled,
  onReset,
}: Omit<ItemActions, 'reference'> & {
  habit: Day['abstinence'][number]
  onReset: () => void
}) {
  const { activity, streak, relapsedOnDate } = habit
  const { name, icon } = activity
  return (
    <>
      <span className={styles.resolution}>
        <ActivityIcon id={icon} fallback="abstinence" />
      </span>
      <div className={styles.details}>
        <h3>{name}</h3>
        <div className={styles.metrics}>
          <strong aria-live="polite">{days(streak.current)}</strong>
          <span>
            <Trophy size={15} aria-hidden="true" />
            Rekord {days(streak.longest)}
          </span>
        </div>
      </div>
      <IconButton
        label={`Zresetuj serię: ${name}`}
        icon={RotateCcw}
        disabled={disabled || relapsedOnDate}
        aria-haspopup="dialog"
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true })
          onReset()
        }}
      />
      <Options name={name} onMenu={onMenu} />
    </>
  )
}
