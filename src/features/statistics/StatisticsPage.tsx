import { ChartNoAxesColumn } from 'lucide-react'
import { PageHeader } from '../../components/layout/AppShell'
import { EmptyState } from '../../components/ui'

export function StatisticsPage() {
  return (
    <>
      <PageHeader title="Statystyki" />
      <EmptyState icon={ChartNoAxesColumn} title="Twoje postępy">
        Tutaj zobaczysz podsumowania aktywności i najdłuższe serie.
      </EmptyState>
    </>
  )
}
