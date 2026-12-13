import { CalendarDays, ChartNoAxesColumn, House, Settings } from 'lucide-react'
import { CalendarPage } from '../../features/calendar/CalendarPage'
import { TodayPage } from '../../features/planner/TodayPage'
import { SettingsPage } from '../../features/settings/SettingsPage'
import { StatisticsPage } from '../../features/statistics/StatisticsPage'

export const routes = [
  { path: '/', label: 'Dzisiaj', Icon: House, Page: TodayPage },
  { path: '/calendar', label: 'Kalendarz', Icon: CalendarDays, Page: CalendarPage },
  { path: '/statistics', label: 'Statystyki', Icon: ChartNoAxesColumn, Page: StatisticsPage },
  { path: '/settings', label: 'Ustawienia', Icon: Settings, Page: SettingsPage },
]
