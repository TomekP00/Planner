import { CalendarDays, ChartNoAxesColumn, House, Settings } from 'lucide-react'
import { lazy } from 'react'
import { TodayPage } from '../../features/planner/TodayPage'

const CalendarPage = lazy(() =>
  import('../../features/calendar/CalendarPage').then((module) => ({
    default: module.CalendarPage,
  })),
)
const StatisticsPage = lazy(() =>
  import('../../features/statistics/StatisticsPage').then((module) => ({
    default: module.StatisticsPage,
  })),
)
const SettingsPage = lazy(() =>
  import('../../features/settings/SettingsPage').then((module) => ({
    default: module.SettingsPage,
  })),
)

export const routes = [
  { path: '/', label: 'Dzisiaj', Icon: House, Page: TodayPage },
  { path: '/calendar', label: 'Kalendarz', Icon: CalendarDays, Page: CalendarPage },
  { path: '/statistics', label: 'Statystyki', Icon: ChartNoAxesColumn, Page: StatisticsPage },
  { path: '/settings', label: 'Ustawienia', Icon: Settings, Page: SettingsPage },
]
