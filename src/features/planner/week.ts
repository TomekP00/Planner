import { addDays, format, startOfWeek } from 'date-fns'
import { pl } from 'date-fns/locale/pl'
import { localDateKey } from '../../utils/localDate'

const weekdays = ['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Niedz']

export { localDateKey }

export function currentWeek(today: Date) {
  const monday = startOfWeek(today, { weekStartsOn: 1 })
  return weekdays.map((label, index) => {
    const date = addDays(monday, index)
    return {
      key: localDateKey(date),
      number: date.getDate(),
      label,
      fullName: format(date, 'EEEE, d MMMM', { locale: pl }),
    }
  })
}
