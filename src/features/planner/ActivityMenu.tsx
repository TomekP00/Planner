import { Archive, CalendarMinus, Pencil, Undo2 } from 'lucide-react'
import { BottomSheet, ConfirmDialog } from '../../components/ui'
import { archiveActivity } from '../../database/repositories/activities'
import { readEditableActivity } from '../../database/repositories/editor'
import { registerRelapse, removeRelapse } from '../../database/repositories/history'
import type { useActivityActions } from './useActivityActions'
import type { Activity } from '../../domain/activities/models'
import { isMandatory } from '../../domain/activities/scheduling'
import type { LocalDate } from '../../utils/localDate'
import styles from './AddActivity.module.scss'

export type MenuState = {
  activity: Activity
  action: 'options' | 'archive' | 'reset'
  relapsed?: boolean
}

type MenuProps = {
  menu: MenuState
  date: LocalDate
  busy: boolean
  changeMenu: (next?: MenuState) => void
  onEdit: (activity: Activity) => void
} & Pick<ReturnType<typeof useActivityActions>, 'run' | 'skip'>

export function ActivityMenu({ menu, date, busy, changeMenu, onEdit, run, skip }: MenuProps) {
  const { activity, action, relapsed } = menu
  const { id, name } = activity
  function close() {
    changeMenu()
  }
  async function apply(operation: () => Promise<unknown>, message?: string) {
    await run(id, operation, message)
    close()
  }
  if (action === 'reset')
    return <RelapseDialog activity={activity} date={date} busy={busy} onClose={close} run={run} />
  if (action === 'archive')
    return (
      <ConfirmDialog
        open
        busy={busy}
        title="Zarchiwizować aktywność?"
        description={`„${name}” zniknie z planu od dzisiaj. Historia pozostanie zapisana.`}
        confirmLabel="Zarchiwizuj"
        onClose={close}
        onConfirm={() => apply(() => archiveActivity(id), 'Zarchiwizowano aktywność.')}
      />
    )

  return (
    <BottomSheet open busy={busy} title={name} onClose={close}>
      {activity.description && <p className={styles.description}>{activity.description}</p>}
      {!activity.archivedOn && (
        <button
          type="button"
          className={styles.option}
          disabled={busy}
          onClick={() => apply(async () => onEdit(await readEditableActivity(id)))}
        >
          <Pencil size={20} aria-hidden="true" /> Edytuj aktywność
        </button>
      )}
      {isMandatory(activity) && (
        <button
          type="button"
          className={styles.option}
          disabled={busy}
          onClick={async () => {
            await skip(id, date)
            close()
          }}
        >
          <CalendarMinus size={20} aria-hidden="true" /> Pomiń tylko ten dzień
        </button>
      )}
      {relapsed && (
        <button
          type="button"
          className={styles.option}
          disabled={busy}
          onClick={() => apply(() => removeRelapse(id, date), 'Cofnięto reset serii.')}
        >
          <Undo2 size={20} aria-hidden="true" /> Cofnij reset serii
        </button>
      )}
      {!activity.archivedOn && (
        <button
          type="button"
          className={styles.option}
          disabled={busy}
          onClick={() => changeMenu({ ...menu, action: 'archive' })}
        >
          <Archive size={20} aria-hidden="true" /> Zarchiwizuj
        </button>
      )}
      {activity.archivedOn && <p>Aktywność w archiwum.</p>}
    </BottomSheet>
  )
}

export function RelapseDialog({
  activity,
  date,
  undo = false,
  busy,
  onClose,
  run,
}: Pick<MenuProps, 'date' | 'busy' | 'run'> & {
  activity: Activity
  undo?: boolean
  onClose: () => void
}) {
  const { id, name } = activity
  return (
    <ConfirmDialog
      open
      busy={busy}
      title={undo ? 'Cofnąć reset serii?' : 'Zresetować serię?'}
      description={
        undo
          ? `Usuń reset „${name}” z dnia ${date}. Pozostałe wpisy nie zmienią się.`
          : `Seria „${name}” wróci do zera w wybranym dniu (${date}). Zachowamy historię poprzednich serii.`
      }
      confirmLabel={undo ? 'Cofnij reset' : 'Zresetuj'}
      onClose={onClose}
      onConfirm={async () => {
        await run(
          id,
          () => (undo ? removeRelapse(id, date) : registerRelapse(id, date)),
          undo ? 'Cofnięto reset serii.' : 'Zapisano reset serii.',
        )
        onClose()
      }}
    />
  )
}
