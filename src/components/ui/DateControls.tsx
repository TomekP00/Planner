import type { ReactNode } from 'react'
import { CalendarCheck } from 'lucide-react'
import styles from './DateControls.module.scss'

export function TodayButton({ onClick }: { onClick: () => void }) {
  return (
    <button className={styles.today} type="button" onClick={onClick}>
      <CalendarCheck size={18} aria-hidden="true" /> Dzisiaj
    </button>
  )
}

export function PeriodSwitcher<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly { value: T; label: ReactNode }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className={styles.switcher}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
