import { CalendarDays } from 'lucide-react'
import { PageHeader } from '../../components/layout/AppShell'
import { EmptyState } from '../../components/ui'

export function CalendarPage() {
  return (
    <>
      <PageHeader title="Kalendarz" />
      <EmptyState icon={CalendarDays} title="Twój plan w kalendarzu">
        Tutaj zobaczysz swoje aktywności w widoku tygodnia i miesiąca.
      </EmptyState>
    </>
  )
}
