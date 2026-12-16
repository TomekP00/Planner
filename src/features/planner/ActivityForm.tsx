import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { IconButton, Select, Switch, TextArea, TextInput } from '../../components/ui'
import type { Activity, Category } from '../../domain/activities/models'
import type { LocalDate, Weekday } from '../../utils/localDate'
import { IconPicker } from './ActivityIcons'
import type { Draft } from './activityDraft'
import styles from './ActivityForm.module.scss'

const weekdays: [Weekday, string][] = [
  [1, 'Pon'],
  [2, 'Wt'],
  [3, 'Śr'],
  [4, 'Czw'],
  [5, 'Pt'],
  [6, 'Sob'],
  [7, 'Ndz'],
]

type FormProps = {
  today: LocalDate
  type: Activity['type']
  draft: Draft
  update: (changes: Partial<Draft>) => void
  categories?: Category[]
  onAddCategory: () => void
  editing: boolean
}

export function ActivityForm({
  type,
  draft,
  update,
  categories,
  today,
  editing,
  onAddCategory,
}: FormProps) {
  const positive = type !== 'abstinence'
  const [expanded, setExpanded] = useState(
    Boolean(draft.description || draft.icon || draft.priority),
  )
  const { weekdays: selected, target } = draft
  return (
    <>
      <TextInput
        label="Nazwa"
        enterKeyHint="done"
        required
        autoComplete="off"
        value={draft.name}
        onChange={(event) => update({ name: event.target.value })}
      />
      {type === 'scheduled' && (
        <div role="group" aria-label="Dni tygodnia">
          <span className={styles.label}>Dni tygodnia</span>
          <div className={styles.weekdays}>
            {weekdays.map(([day, label]) => {
              const pressed = selected.includes(day)
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() =>
                    update({
                      weekdays: pressed
                        ? selected.filter((value) => value !== day)
                        : [...selected, day],
                    })
                  }
                >
                  {label}
                </button>
              )
            })}
          </div>
          {editing && <p>Zmiana dni obowiązuje od dzisiaj.</p>}
        </div>
      )}
      {type === 'weeklyGoal' && (
        <div>
          <div role="group" aria-label="Cel na tydzień" className={styles.stepper}>
            <IconButton
              icon={Minus}
              label="Zmniejsz cel"
              disabled={target <= 1}
              onClick={() => update({ target: target - 1 })}
            />
            <strong aria-live="polite">
              {target} {target === 1 ? 'raz' : 'razy'} w tygodniu
            </strong>
            <IconButton
              icon={Plus}
              label="Zwiększ cel"
              disabled={target >= 7}
              onClick={() => update({ target: target + 1 })}
            />
          </div>
          {editing && <p>Nowy cel obowiązuje od przyszłego poniedziałku.</p>}
        </div>
      )}
      {!positive && (
        <TextInput
          label="Data rozpoczęcia"
          type="date"
          required
          disabled={editing}
          value={draft.startDate}
          max={today}
          onChange={(event) => update({ startDate: event.target.value })}
        />
      )}
      <Select
        label="Kategoria"
        value={draft.categoryId}
        disabled={!categories}
        onChange={(event) => {
          if (event.target.value === 'new') onAddCategory()
          else update({ categoryId: event.target.value })
        }}
      >
        <option value="">Bez kategorii</option>
        {categories?.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
        <option value="new">+ Dodaj kategorię</option>
      </Select>
      {positive && (
        <Switch
          label="Śledź serię"
          checked={draft.trackStreak}
          onChange={(event) => update({ trackStreak: event.target.checked })}
        />
      )}
      <details open={expanded} onToggle={(event) => setExpanded(event.currentTarget.open)}>
        <summary>{positive ? 'Opis, priorytet i ikona' : 'Opis i ikona'}</summary>
        <div className={styles.options}>
          <TextArea
            label="Opis"
            value={draft.description}
            onChange={(event) => update({ description: event.target.value })}
          />
          {positive && (
            <Select
              label="Priorytet"
              value={draft.priority ?? ''}
              onChange={(event) =>
                update({ priority: (event.target.value || undefined) as Draft['priority'] })
              }
            >
              <option value="">Bez priorytetu</option>
              <option value="low">Niski</option>
              <option value="medium">Średni</option>
              <option value="high">Wysoki</option>
            </Select>
          )}
          <IconPicker value={draft.icon} onChange={(icon) => update({ icon })} />
        </div>
      </details>
    </>
  )
}
