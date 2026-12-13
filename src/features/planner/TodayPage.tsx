import { useState } from 'react'
import { CheckCheck, ChevronDown, ChevronUp } from 'lucide-react'
import { EmptyState, IconButton, SectionHeader } from '../../components/ui'
import { AbstinenceCard, TaskList, WeeklyGoal } from './Activities'
import { AddActivity } from './AddActivity'
import { DailyProgress, useToday, WeekHeader } from './DayOverview'
import { sampleGoals, sampleResolution, sampleTasks } from './fixtures'
import { localDateKey } from './week'
import styles from './TodayPage.module.scss'

export function TodayPage() {
  const today = useToday()
  return <DayPreview key={localDateKey(today)} today={today} />
}

function DayPreview({ today }: { today: Date }) {
  const [selected, setSelected] = useState(() => localDateKey(today))
  const [tasksByDate, setTasksByDate] = useState<Record<string, typeof sampleTasks>>({})
  const [expanded, setExpanded] = useState(true)
  const tasks = tasksByDate[selected] ?? sampleTasks
  const pending = tasks.filter((task) => !task.done)
  const completed = tasks.filter((task) => task.done)

  function toggleTask(id: string) {
    const updated = tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task))
    setTasksByDate({ ...tasksByDate, [selected]: updated })
  }

  return (
    <div className={styles.planner}>
      <WeekHeader today={today} selected={selected} onSelect={setSelected} />
      <DailyProgress done={completed.length} total={tasks.length} />
      <section>
        <SectionHeader title="Do wykonania" count={pending.length} />
        {pending.length > 0 ? (
          <TaskList tasks={pending} onToggle={toggleTask} />
        ) : (
          <EmptyState icon={CheckCheck} title="Wszystko wykonane!" />
        )}
      </section>
      <section>
        <SectionHeader title="Cele tygodniowe" action="Opcjonalne dzisiaj" />
        <div className={styles.goals}>
          {sampleGoals.map((goal) => (
            <WeeklyGoal key={goal.id} {...goal} />
          ))}
        </div>
      </section>
      <section>
        <SectionHeader title="Moje postanowienia" />
        <AbstinenceCard {...sampleResolution} />
      </section>
      <section>
        <SectionHeader
          title="Wykonane zadania"
          count={completed.length}
          action={
            <IconButton
              icon={expanded ? ChevronUp : ChevronDown}
              label={expanded ? 'Zwiń wykonane zadania' : 'Rozwiń wykonane zadania'}
              aria-expanded={expanded}
              aria-controls="completed"
              onClick={() => setExpanded(!expanded)}
            />
          }
        />
        <div id="completed" hidden={!expanded}>
          {completed.length > 0 ? (
            <TaskList tasks={completed} onToggle={toggleTask} />
          ) : (
            <p className={styles.empty}>Brak wykonanych zadań.</p>
          )}
        </div>
      </section>
      <AddActivity />
    </div>
  )
}
