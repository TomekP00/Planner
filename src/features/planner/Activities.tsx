import { useState } from 'react'
import { Check, Flame, GripVertical, Plus, RotateCcw, Trophy, type LucideIcon } from 'lucide-react'
import { Card, Checkbox, ConfirmDialog, IconButton, SegmentedProgress } from '../../components/ui'
import styles from './Activities.module.scss'

type Task = {
  id: string
  name: string
  description?: string
  streak?: number
  done: boolean
}

type TaskListProps = {
  tasks: Task[]
  onToggle: (id: string) => void
}

export function TaskList({ tasks, onToggle }: TaskListProps) {
  return (
    <Card className={styles.tasks}>
      <ul>
        {tasks.map(({ id, name, description, streak, done }) => (
          <li key={id} className={styles.row} data-done={done}>
            {!done && <GripVertical className={styles.grip} size={18} aria-hidden="true" />}
            <Checkbox
              checked={done}
              onChange={() => onToggle(id)}
              label={
                <>
                  <span className={styles.name}>{name}</span>
                  {description && <span className={styles.description}>{description}</span>}
                </>
              }
            />
            {!done && streak !== undefined && (
              <span className={styles.streak} aria-label={`Seria: ${streak} dni`} role="img">
                <Flame size={16} aria-hidden="true" />
                {streak}
              </span>
            )}
          </li>
        ))}
      </ul>
    </Card>
  )
}

type WeeklyGoalProps = {
  name: string
  icon: LucideIcon
  count: number
  target: number
}

export function WeeklyGoal({ name, icon: Icon, count, target }: WeeklyGoalProps) {
  const [checked, setChecked] = useState(false)
  const value = count + Number(checked)

  return (
    <Card className={styles.goal}>
      <span className={styles.symbol}>
        <Icon size={22} aria-hidden="true" />
      </span>
      <div className={styles.goalDetails}>
        <div className={styles.goalName}>
          <h3>{name}</h3>
          <span>
            {value}/{target}
          </span>
        </div>
        <SegmentedProgress label={name} value={value} max={target} />
      </div>
      <IconButton
        className={styles.add}
        icon={checked ? Check : Plus}
        label={`Wykonano dzisiaj: ${name}`}
        aria-pressed={checked}
        onClick={() => setChecked(!checked)}
      />
    </Card>
  )
}

type ResolutionProps = {
  name: string
  icon: LucideIcon
  days: number
  longest: number
}

export function AbstinenceCard({ name, icon: Icon, days, longest }: ResolutionProps) {
  const [confirming, setConfirming] = useState(false)
  const [reset, setReset] = useState(false)

  return (
    <Card className={styles.resolution}>
      <span className={styles.symbol}>
        <Icon size={22} aria-hidden="true" />
      </span>
      <div>
        <h3>{name}</h3>
        <div className={styles.metrics}>
          <strong aria-live="polite">{reset ? 0 : days} dni</strong>
          <span>
            <Trophy size={15} aria-hidden="true" />
            Rekord {longest} dni
          </span>
        </div>
      </div>
      <IconButton
        label={`Zresetuj serię: ${name}`}
        icon={RotateCcw}
        disabled={reset}
        aria-haspopup="dialog"
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true })
          setConfirming(true)
        }}
      />
      <ConfirmDialog
        open={confirming}
        title="Zresetować serię?"
        description={`Licznik „${name}” wróci do zera. Twój rekord pozostanie bez zmian.`}
        confirmLabel="Zresetuj"
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          setReset(true)
          setConfirming(false)
        }}
      />
    </Card>
  )
}
