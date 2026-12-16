import {
  Bike,
  BookOpen,
  Check,
  Coffee,
  Droplets,
  Dumbbell,
  Footprints,
  Heart,
  Moon,
  Sprout,
  Sun,
  Target,
} from 'lucide-react'
import styles from './ActivityForm.module.scss'

const icons = [
  { id: 'book', name: 'Książka', icon: BookOpen },
  { id: 'dumbbell', name: 'Hantel', icon: Dumbbell },
  { id: 'walk', name: 'Spacer', icon: Footprints },
  { id: 'water', name: 'Woda', icon: Droplets },
  { id: 'heart', name: 'Serce', icon: Heart },
  { id: 'bike', name: 'Rower', icon: Bike },
  { id: 'sprout', name: 'Roślina', icon: Sprout },
  { id: 'coffee', name: 'Kawa', icon: Coffee },
  { id: 'sun', name: 'Słońce', icon: Sun },
  { id: 'moon', name: 'Księżyc', icon: Moon },
  { id: 'target', name: 'Cel', icon: Target },
]

export function ActivityIcon({
  id,
  fallback,
  size = 22,
}: {
  id?: string
  fallback?: 'weeklyGoal' | 'abstinence'
  size?: number
}) {
  const Icon =
    icons.find((item) => item.id === id)?.icon ??
    (fallback === 'weeklyGoal' ? Target : fallback === 'abstinence' ? Sprout : undefined)
  return Icon ? <Icon size={size} aria-hidden="true" /> : null
}

export function IconPicker({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div role="group" aria-label="Ikona">
      <span className={styles.label}>Ikona</span>
      <div className={styles.icons}>
        <button type="button" aria-pressed={!value} onClick={() => onChange('')}>
          Brak
        </button>
        {icons.map(({ id, name, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-label={name}
            aria-pressed={value === id}
            onClick={() => onChange(id)}
          >
            <Icon size={20} aria-hidden="true" />
            {value === id && <Check size={12} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </div>
  )
}
