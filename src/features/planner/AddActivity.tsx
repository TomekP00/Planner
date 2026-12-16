import { useRef, useState, type FormEvent } from 'react'
import { CalendarDays, ChevronRight, Repeat, Sprout, Target } from 'lucide-react'
import { BottomSheet, Button, Select, TextInput } from '../../components/ui'
import { createActivity } from '../../database/repositories/activities'
import { createCategory } from '../../database/repositories/categories'
import { editActivity } from '../../database/repositories/editor'
import type { Activity } from '../../domain/activities/models'
import { useCategories } from '../../hooks/usePlanner'
import type { LocalDate } from '../../utils/localDate'
import { activityDraft, activityInput } from './activityDraft'
import { ActivityForm } from './ActivityForm'
import { IconPicker } from './ActivityIcons'
import styles from './AddActivity.module.scss'
import form from './ActivityForm.module.scss'

const activityTypes = [
  {
    type: 'daily',
    icon: Repeat,
    title: 'Codzienna aktywność',
    detail: 'Zadanie wykonywane każdego dnia.',
  },
  {
    type: 'scheduled',
    icon: CalendarDays,
    title: 'Aktywność w wybrane dni',
    detail: 'Zadanie wykonywane w określone dni tygodnia.',
  },
  {
    type: 'weeklyGoal',
    icon: Target,
    title: 'Cel tygodniowy',
    detail: 'Wykonaj aktywność określoną liczbę razy w tygodniu.',
  },
  {
    type: 'abstinence',
    icon: Sprout,
    title: 'Postanowienie',
    detail: 'Śledź czas bez złamania postanowienia.',
  },
] as const

type EditorProps = {
  today: LocalDate
  initial?: Activity
  onClose: () => void
  onSaved: (message: string) => void
}

export function ActivityEditor({ today, initial, onClose, onSaved }: EditorProps) {
  const categories = useCategories()
  const [type, setType] = useState(initial?.type)
  const [draft, setDraft] = useState(() => activityDraft(today, initial))
  const [newCategory, setNewCategory] = useState(false)
  const [category, setCategory] = useState({ name: '', color: '', icon: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)
  const title = newCategory
    ? 'Nowa kategoria'
    : initial
      ? 'Edytuj aktywność'
      : (activityTypes.find((item) => item.type === type)?.title ?? 'Dodaj nową aktywność')

  function back() {
    setError('')
    if (newCategory) setNewCategory(false)
    else setType(undefined)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current || !type) return
    saving.current = true
    setBusy(true)
    setError('')
    try {
      if (newCategory) {
        if (!category.name.trim()) return setError('Podaj nazwę kategorii.')
        const created = await createCategory(category)
        setDraft({ ...draft, categoryId: created.id })
        setCategory({ name: '', color: '', icon: '' })
        setNewCategory(false)
        return
      }
      const input = activityInput(type, draft, today)
      if (typeof input === 'string') return setError(input)
      if (initial) await editActivity(initial.id, input)
      else await createActivity(input)
      onSaved(initial ? 'Zapisano zmiany.' : 'Dodano aktywność.')
    } catch {
      setError('Nie udało się zapisać. Spróbuj ponownie.')
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  return (
    <BottomSheet
      title={title}
      open
      busy={busy}
      onClose={newCategory ? back : onClose}
      onBack={newCategory || (type && !initial) ? back : undefined}
    >
      {!type ? (
        activityTypes.map(({ type, icon: Icon, title, detail }) => (
          <button key={type} type="button" className={styles.option} onClick={() => setType(type)}>
            <span className={styles.icon}>
              <Icon size={22} aria-hidden="true" />
            </span>
            <span>
              <strong>{title}</strong>
              {detail}
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        ))
      ) : (
        <form
          className={form.form}
          noValidate
          onSubmit={submit}
          key={newCategory ? 'category' : type}
        >
          {newCategory ? (
            <CategoryFields category={category} setCategory={setCategory} />
          ) : (
            <ActivityForm
              type={type}
              today={today}
              editing={!!initial}
              draft={draft}
              update={(changes) => setDraft({ ...draft, ...changes })}
              categories={categories}
              onAddCategory={() => {
                setError('')
                setNewCategory(true)
              }}
            />
          )}
          <div className={form.footer}>
            {error && <div role="alert">{error}</div>}
            <Button type="submit" disabled={busy || !categories}>
              {busy
                ? 'Zapisywanie…'
                : newCategory
                  ? 'Dodaj kategorię'
                  : initial
                    ? 'Zapisz zmiany'
                    : 'Dodaj aktywność'}
            </Button>
          </div>
        </form>
      )}
    </BottomSheet>
  )
}

export type CategoryDraft = { name: string; color: string; icon: string }

export function CategoryFields({
  category,
  setCategory,
}: {
  category: CategoryDraft
  setCategory: (category: CategoryDraft) => void
}) {
  return (
    <>
      <TextInput
        label="Nazwa kategorii"
        enterKeyHint="done"
        required
        value={category.name}
        onChange={(event) => setCategory({ ...category, name: event.target.value })}
      />
      <Select
        label="Kolor"
        value={category.color}
        onChange={(event) => setCategory({ ...category, color: event.target.value })}
      >
        <option value="">Bez koloru</option>
        <option value="sage">Szałwiowy</option>
        <option value="blue">Niebieski</option>
        <option value="pink">Różowy</option>
        <option value="orange">Pomarańczowy</option>
      </Select>
      <IconPicker value={category.icon} onChange={(icon) => setCategory({ ...category, icon })} />
    </>
  )
}
