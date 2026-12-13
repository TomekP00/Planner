import { useState } from 'react'
import { CalendarDays, ChevronRight, Repeat, Sprout, Target } from 'lucide-react'
import { BottomSheet, FloatingActionButton } from '../../components/ui'
import styles from './AddActivity.module.scss'

const activityTypes = [
  { icon: Repeat, title: 'Codzienna aktywność', detail: 'Zadanie wykonywane każdego dnia.' },
  {
    icon: CalendarDays,
    title: 'Aktywność w wybrane dni',
    detail: 'Zadanie wykonywane w określone dni tygodnia.',
  },
  {
    icon: Target,
    title: 'Cel tygodniowy',
    detail: 'Wykonaj aktywność określoną liczbę razy w tygodniu.',
  },
  { icon: Sprout, title: 'Postanowienie', detail: 'Śledź czas bez złamania postanowienia.' },
]

export function AddActivity() {
  const [open, setOpen] = useState(false)
  const title = 'Dodaj nową aktywność'

  return (
    <>
      <FloatingActionButton
        label={title}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true })
          setOpen(true)
        }}
      />
      <BottomSheet title={title} open={open} onClose={() => setOpen(false)}>
        {activityTypes.map(({ icon: Icon, title, detail }) => (
          <button
            key={title}
            type="button"
            className={styles.option}
            onClick={() => setOpen(false)}
          >
            <span className={styles.icon}>
              <Icon size={22} aria-hidden="true" />
            </span>
            <span>
              <strong>{title}</strong>
              {detail}
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        ))}
      </BottomSheet>
    </>
  )
}
