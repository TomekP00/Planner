import { useState } from 'react'
import { FloatingLayer } from '../../components/layout/ScreenTransition'
import { CheckCheck, ChevronUp, ListPlus } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { instant, standard } from '../../styles/motion'
import { EmptyState, FloatingActionButton, IconButton, SectionHeader } from '../../components/ui'
import { useToday } from '../../hooks/useToday'
import { PlannerBoundary, PlannerNotice, SkippedTasks } from './PlannerFeedback'
import { useActivityActions, useNotice } from './useActivityActions'
import { updateActivityOrder } from '../../database/repositories/activities'
import type { Activity } from '../../domain/activities/models'
import { useDayView } from '../../hooks/usePlanner'
import { parseLocalDate, type LocalDate } from '../../utils/localDate'
import { AbstinenceCard, Task, WeeklyGoal } from './Activities'
import { ActivityEditor } from './AddActivity'
import { ActivityMenu, type MenuState } from './ActivityMenu'
import { DailyProgress, WeekHeader } from './DayOverview'
import { SortableList } from './SortableList'
import styles from './TodayPage.module.scss'

export function TodayPage() {
  const today = useToday()
  const [selection, setSelection] = useState({ today, date: today })
  const date = selection.today === today ? selection.date : today
  const [editor, setEditor] = useState<{ initial?: Activity }>()
  const [notice, setNotice] = useNotice()
  const actions = useActivityActions(setNotice)
  const [menu, setMenu] = useState<MenuState & { date: LocalDate }>()

  return (
    <div className={styles.planner}>
      <WeekHeader
        today={parseLocalDate(today)}
        selected={date}
        onSelect={(date) => setSelection({ today, date })}
      />
      <PlannerBoundary>
        <DayContent
          key={date}
          date={date}
          today={today}
          actions={actions}
          onMenu={(next) => setMenu({ ...next, date })}
        />
      </PlannerBoundary>
      <FloatingLayer>
        <FloatingActionButton
          label="Dodaj nową aktywność"
          aria-haspopup="dialog"
          aria-expanded={!!editor && !editor.initial}
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true })
            setEditor({})
          }}
        />
      </FloatingLayer>
      <PlannerBoundary>
        <AnimatePresence mode="wait">
          {menu && (
            <ActivityMenu
              key={menu.action}
              menu={menu}
              date={menu.date}
              busy={actions.busy.has(menu.activity.id)}
              changeMenu={(next) => setMenu(next && { ...next, date: menu.date })}
              run={actions.run}
              skip={actions.skip}
              onEdit={(initial) => setEditor({ initial })}
            />
          )}
          {!menu && editor && (
            <ActivityEditor
              key="editor"
              initial={editor.initial}
              today={today}
              onClose={() => setEditor(undefined)}
              onSaved={(message) => {
                setEditor(undefined)
                setNotice({ message })
              }}
            />
          )}
        </AnimatePresence>
      </PlannerBoundary>
      <PlannerNotice notice={notice} />
    </div>
  )
}

type DayProps = {
  date: LocalDate
  today: LocalDate
  onMenu: (menu: MenuState) => void
  actions: ReturnType<typeof useActivityActions>
}

function DayContent({ date, today, onMenu, actions }: DayProps) {
  const future = date > today
  const reference = future ? today : date
  const view = useDayView(date, today)
  const [expanded, setExpanded] = useState(true)
  const transition = useReducedMotion() ? instant : standard
  const { run, busy, complete } = actions

  function order(ids: string[]) {
    return run('order', () => updateActivityOrder(ids))
  }

  function options(activity: Activity, relapsed = false) {
    return {
      disabled: future || busy.has(activity.id),
      onMenu: () => onMenu({ action: 'options', activity, relapsed }),
    }
  }

  function positive(activity: Activity, done: boolean) {
    return {
      ...options(activity),
      reference,
      onToggle: () => complete(activity.id, date, done),
    }
  }

  function tasks(items: Activity[], done: boolean) {
    return (
      <SortableList grouped items={items.map((activity) => ({ activity }))} onOrder={order}>
        {({ activity }) => <Task activity={activity} done={done} {...positive(activity, done)} />}
      </SortableList>
    )
  }

  if (!view)
    return (
      <p role="status" className={styles.empty}>
        Wczytywanie planu…
      </p>
    )
  const { pending, completed, skipped, weeklyGoals, abstinence, progress, hasActivities } = view
  return (
    <>
      <DailyProgress {...progress} />
      {!hasActivities && (
        <section>
          <EmptyState title="Zaplanuj swój pierwszy dzień." icon={ListPlus}>
            Wybierz „Dodaj nową aktywność”, aby zacząć.
          </EmptyState>
        </section>
      )}
      {future && hasActivities && (
        <p className={styles.empty}>Wykonanie możesz zaznaczyć najwcześniej w wybranym dniu.</p>
      )}
      {progress.mandatory > 0 && (
        <section>
          <SectionHeader title="Do wykonania" count={pending.length} />
          {pending.length ? (
            tasks(pending, false)
          ) : (
            <EmptyState icon={CheckCheck} title="Wszystkie zadania wykonane." />
          )}
        </section>
      )}
      <SkippedTasks skipped={skipped} date={date} {...actions} />
      {weeklyGoals.length > 0 && (
        <section>
          <SectionHeader
            title="Cele tygodniowe"
            action={date === today ? 'Opcjonalne dzisiaj' : 'Opcjonalne'}
          />
          <SortableList items={weeklyGoals} onOrder={order}>
            {(goal) => (
              <WeeklyGoal goal={goal} {...positive(goal.activity, goal.completedOnDate)} />
            )}
          </SortableList>
        </section>
      )}
      {abstinence.length > 0 && (
        <section>
          <SectionHeader title="Moje postanowienia" />
          <SortableList items={abstinence} onOrder={order}>
            {(habit) => (
              <AbstinenceCard
                habit={habit}
                {...options(habit.activity, habit.relapsedOnDate)}
                onReset={() => onMenu({ action: 'reset', activity: habit.activity })}
              />
            )}
          </SortableList>
        </section>
      )}
      {completed.length > 0 && (
        <section>
          <SectionHeader
            title="Wykonane zadania"
            count={completed.length}
            action={
              <motion.span
                className={styles.chevron}
                initial={false}
                animate={{ rotate: expanded ? 0 : 180 }}
                transition={transition}
              >
                <IconButton
                  icon={ChevronUp}
                  label={expanded ? 'Zwiń wykonane zadania' : 'Rozwiń wykonane zadania'}
                  aria-expanded={expanded}
                  aria-controls="completed"
                  onClick={() => setExpanded((value) => !value)}
                />
              </motion.span>
            }
          />
          <motion.div
            id="completed"
            className={styles.completed}
            inert={!expanded}
            aria-hidden={!expanded}
            initial={false}
            animate={{
              gridTemplateRows: expanded ? '1fr' : '0fr',
              opacity: expanded ? 1 : 0,
              overflow: 'clip',
              transitionEnd: { overflow: expanded ? 'visible' : 'clip' },
            }}
            transition={transition}
          >
            <div>{tasks(completed, true)}</div>
          </motion.div>
        </section>
      )}
    </>
  )
}
