import { AnimatePresence } from 'motion/react'
import { useState } from 'react'
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Pencil,
  Plus,
  Tag,
  Trash2,
} from 'lucide-react'
import { BottomSheet, Button, ConfirmDialog, IconButton } from '../../components/ui'
import { permanentlyDeleteActivity, restoreActivity } from '../../database/repositories/activities'
import {
  createCategory,
  deleteCategory,
  updateCategory,
  updateCategoryOrder,
} from '../../database/repositories/categories'
import type { SettingsData } from '../../database/repositories/data'
import { readEditableActivity } from '../../database/repositories/editor'
import type { Activity, Category, Schedule } from '../../domain/activities/models'
import type { LocalDate } from '../../utils/localDate'
import { polishDate, weekdayNames } from '../calendar/dates'
import { ActivityEditor, CategoryFields, type CategoryDraft } from '../planner/AddActivity'
import { ActivityMenu } from '../planner/ActivityMenu'
import { ActivityIcon } from '../planner/ActivityIcons'
import { useActivityActions, useNotice } from '../planner/useActivityActions'
import form from '../planner/ActivityForm.module.scss'
import styles from './ManagementSheet.module.scss'

const titles = { active: 'Moje aktywności', archived: 'Archiwum', categories: 'Kategorie' }
const groups = [
  { type: 'daily', label: 'Codzienne aktywności' },
  { type: 'scheduled', label: 'Aktywności w wybrane dni' },
  { type: 'weeklyGoal', label: 'Cele tygodniowe' },
  { type: 'abstinence', label: 'Postanowienia' },
] as const
const types = {
  daily: 'Codzienna',
  scheduled: 'Wybrane dni',
  weeklyGoal: 'Cel tygodniowy',
  abstinence: 'Postanowienie',
}
export type Manager = keyof typeof titles
type Props = { manager: Manager; data: SettingsData; today: LocalDate; onClose: () => void }
type Action =
  | { kind: 'editor'; activity?: Activity }
  | { kind: 'archive' | 'delete'; activity: Activity }
  | { kind: 'category'; category?: Category }
  | { kind: 'remove'; category: Category }

function scheduleLabel(schedule: Schedule, activity: Activity) {
  switch (schedule.type) {
    case 'daily':
      return 'Codziennie'
    case 'scheduled':
      return schedule.weekdays.map((day) => weekdayNames[day - 1]).join(', ')
    case 'weeklyGoal':
      return schedule.target + (schedule.target === 1 ? ' raz' : ' razy') + ' w tygodniu'
    case 'abstinence':
      return 'Od ' + polishDate(activity.startDate, 'd MMM yyyy')
  }
}

export function ManagementSheet({ manager, data, today, onClose }: Props) {
  const [action, setAction] = useState<Action>()
  const [notice, notify] = useNotice()
  const actions = useActivityActions(notify)
  const { run, busy } = actions
  const working = busy.size > 0
  const categories = manager === 'categories'
  const archived = manager === 'archived'
  function close() {
    setAction(undefined)
  }
  function reorder(index: number, offset: number) {
    const ids = data.categories.map((row) => row.id)
    const other = index + offset
    const id = ids[index]!
    ids[index] = ids[other]!
    ids[other] = id
    void run('category-order', () => updateCategoryOrder(ids))
  }
  async function remove() {
    if (action?.kind === 'remove') {
      const { id } = action.category
      await run(id, () => deleteCategory(id), 'Usunięto kategorię.')
    } else if (action?.kind === 'delete') {
      const { id, archivedOn } = action.activity
      if (archivedOn)
        await run(id, () => permanentlyDeleteActivity(id, archivedOn), 'Trwale usunięto aktywność.')
    }
    close()
  }
  function taskRow(activity: Activity, detail: string) {
    const { id, name, categoryId } = activity
    const category = data.categories.find((item) => item.id === categoryId)
    return (
      <li className={styles.item} key={id}>
        <div>
          <strong>{name}</strong>
          <small>{detail}</small>
          {category && <small>{category.name}</small>}
        </div>
        {archived ? (
          <>
            <IconButton
              icon={ArchiveRestore}
              label={'Przywróć: ' + name}
              disabled={working}
              onClick={() => run(id, () => restoreActivity(id), 'Przywrócono aktywność.')}
            />
            <IconButton
              icon={Trash2}
              label={'Usuń trwale: ' + name}
              className={styles.danger}
              disabled={working}
              aria-haspopup="dialog"
              onClick={() => setAction({ kind: 'delete', activity })}
            />
          </>
        ) : (
          <>
            <IconButton
              icon={Pencil}
              label={'Edytuj: ' + name}
              disabled={working}
              aria-haspopup="dialog"
              onClick={() =>
                run(id, async () =>
                  setAction({ kind: 'editor', activity: await readEditableActivity(id) }),
                )
              }
            />
            <IconButton
              icon={Archive}
              label={'Zarchiwizuj: ' + name}
              disabled={working}
              aria-haspopup="dialog"
              onClick={() => setAction({ kind: 'archive', activity })}
            />
          </>
        )}
      </li>
    )
  }
  return (
    <>
      <BottomSheet title={titles[manager]} onClose={onClose} busy={working}>
        <div className={styles.stack}>
          {notice && <p role={notice.error ? 'alert' : 'status'}>{notice.message}</p>}
          {!archived && (
            <Button
              variant="secondary"
              aria-haspopup="dialog"
              disabled={working}
              onClick={() => setAction(categories ? { kind: 'category' } : { kind: 'editor' })}
            >
              <Plus size={19} aria-hidden="true" />
              {categories ? 'Dodaj kategorię' : 'Dodaj nową aktywność'}
            </Button>
          )}
          {categories ? (
            <>
              {!data.categories.length && <p>Nie masz jeszcze kategorii.</p>}
              <ul>
                {data.categories.map((category, index) => {
                  const { id, name, color, icon } = category
                  return (
                    <li key={id} className={styles.category}>
                      <div className={styles.item}>
                        <span data-color={color} className={styles.symbol}>
                          {icon ? (
                            <ActivityIcon id={icon} size={19} />
                          ) : (
                            <Tag aria-hidden="true" size={19} />
                          )}
                        </span>
                        <div>
                          <strong>{name}</strong>
                          <small>Aktywności: {data.categoryCounts.get(id) ?? 0}</small>
                        </div>
                      </div>
                      <div className={styles.actions}>
                        <IconButton
                          icon={ArrowUp}
                          label={'Przesuń wyżej: ' + name}
                          disabled={working || index === 0}
                          onClick={() => reorder(index, -1)}
                        />
                        <IconButton
                          icon={ArrowDown}
                          label={'Przesuń niżej: ' + name}
                          disabled={working || index === data.categories.length - 1}
                          onClick={() => reorder(index, 1)}
                        />
                        <IconButton
                          icon={Pencil}
                          label={'Edytuj: ' + name}
                          disabled={working}
                          aria-haspopup="dialog"
                          onClick={() => setAction({ kind: 'category', category })}
                        />
                        <IconButton
                          icon={Trash2}
                          label={'Usuń kategorię: ' + name}
                          className={styles.danger}
                          disabled={working}
                          aria-haspopup="dialog"
                          onClick={() => setAction({ kind: 'remove', category })}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </>
          ) : archived ? (
            <>
              <p>Przywrócenie zachowa historię i wznowi plan od dzisiaj.</p>
              {!data.archived.length && <p>Archiwum jest puste.</p>}
              <ul>
                {data.archived.map(({ activity, schedule }) =>
                  taskRow(
                    activity,
                    types[schedule.type] +
                      ' · W archiwum od ' +
                      polishDate(activity.archivedOn!, 'd MMM yyyy'),
                  ),
                )}
              </ul>
            </>
          ) : (
            <>
              {!data.active.length && <p>Nie masz aktywnych aktywności.</p>}
              {groups.map(({ type, label }) => {
                const rows = data.active.filter((row) => row.schedule.type === type)
                return (
                  rows.length > 0 && (
                    <section key={type}>
                      <h3>{label}</h3>
                      <ul>
                        {rows.map(({ activity, schedule }) =>
                          taskRow(activity, scheduleLabel(schedule, activity)),
                        )}
                      </ul>
                    </section>
                  )
                )
              })}
            </>
          )}
        </div>
      </BottomSheet>
      <AnimatePresence>
        {action?.kind === 'editor' && (
          <ActivityEditor
            key="activity"
            initial={action.activity}
            today={today}
            onClose={close}
            onSaved={(message) => {
              notify({ message })
              close()
            }}
          />
        )}
        {action?.kind === 'category' && (
          <CategoryEditor key="category" initial={action.category} onClose={close} />
        )}
      </AnimatePresence>
      {action?.kind === 'archive' && (
        <ActivityMenu
          menu={{ activity: action.activity, action: 'archive' }}
          date={today}
          changeMenu={close}
          busy={working}
          onEdit={(activity) => setAction({ kind: 'editor', activity })}
          run={run}
          skip={actions.skip}
        />
      )}
      {action?.kind === 'delete' && (
        <ConfirmDialog
          title="Usunąć aktywność na zawsze?"
          open
          busy={working}
          onClose={close}
          description={
            '„' +
            action.activity.name +
            '” i cała powiązana historia zostaną usunięte. Bez kopii zapasowej nie można tego cofnąć.'
          }
          confirmLabel="Usuń trwale"
          onConfirm={remove}
        />
      )}
      {action?.kind === 'remove' && (
        <ConfirmDialog
          title="Usunąć kategorię?"
          open
          busy={working}
          onClose={close}
          description={
            'Usuniemy kategorię „' +
            action.category.name +
            '”. Wszystkie jej aktywności pozostaną bez kategorii i zachowają swoją historię.'
          }
          confirmLabel="Usuń kategorię"
          onConfirm={remove}
        />
      )}
    </>
  )
}

function CategoryEditor({ initial, onClose }: { initial?: Category; onClose: () => void }) {
  const [draft, setDraft] = useState<CategoryDraft>({
    name: initial?.name ?? '',
    color: initial?.color ?? '',
    icon: initial?.icon ?? '',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function save() {
    if (busy) return
    if (!draft.name.trim()) return setError('Podaj nazwę kategorii.')
    setBusy(true)
    try {
      if (initial) await updateCategory(initial.id, draft)
      else await createCategory(draft)
      onClose()
    } catch {
      setError('Nie udało się zapisać kategorii. Spróbuj ponownie.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <BottomSheet
      title={initial ? 'Edytuj kategorię' : 'Nowa kategoria'}
      onClose={onClose}
      busy={busy}
    >
      <form
        className={form.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
      >
        <CategoryFields category={draft} setCategory={setDraft} />
        <div className={form.footer}>
          {error && <div role="alert">{error}</div>}
          <Button type="submit" disabled={busy}>
            {initial ? 'Zapisz zmiany' : 'Dodaj kategorię'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  )
}
