import type { Activity, ActivityMetadata, NewActivity } from '../../domain/activities/models'
import { localDateKey, parseLocalDate, type LocalDate, type Weekday } from '../../utils/localDate'

export type Draft = {
  name: string
  description: string
  icon: string
  categoryId: string
  priority: ActivityMetadata['priority']
  trackStreak: boolean
  weekdays: readonly Weekday[]
  target: number
  startDate: string
}

export function activityDraft(today: LocalDate, initial?: Activity): Draft {
  return {
    name: initial?.name ?? '',
    description: initial?.description ?? '',
    icon: initial?.icon ?? '',
    categoryId: initial?.categoryId ?? '',
    priority: initial?.priority,
    trackStreak: initial?.trackStreak ?? false,
    weekdays: initial?.type === 'scheduled' ? initial.weekdays : [],
    target: initial?.type === 'weeklyGoal' ? initial.target : 3,
    startDate: initial?.startDate ?? today,
  }
}

export function activityInput(
  type: Activity['type'],
  draft: Draft,
  today: LocalDate,
): NewActivity | string {
  const {
    name,
    description,
    icon,
    categoryId,
    priority,
    trackStreak,
    weekdays,
    target,
    startDate,
  } = draft
  if (!name.trim()) return 'Podaj nazwę aktywności.'
  const metadata = { name, description, icon, categoryId: categoryId || undefined }
  const positive = { ...metadata, priority, trackStreak }
  switch (type) {
    case 'daily':
      return { ...positive, type }
    case 'scheduled':
      if (!weekdays.length) return 'Wybierz przynajmniej jeden dzień tygodnia.'
      return { ...positive, type, weekdays }
    case 'weeklyGoal':
      if (!Number.isInteger(target) || target < 1 || target > 7) return 'Wybierz cel od 1 do 7.'
      return { ...positive, type, target }
    case 'abstinence': {
      try {
        const date = localDateKey(parseLocalDate(startDate))
        if (date > today) return 'Data rozpoczęcia nie może być w przyszłości.'
        return { ...metadata, type, startDate: date }
      } catch {
        return 'Wybierz poprawną datę rozpoczęcia.'
      }
    }
  }
}
