import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { readStatisticsHistory } from '../database/repositories/queries'
import type { Period } from '../domain/statistics/periods'
import { periodStatistics, statisticsHistory } from '../domain/statistics/statistics'
import type { LocalDate } from '../utils/localDate'

export function useStatistics(today: LocalDate, period: Period, anchor: LocalDate) {
  const source = useLiveQuery(
    async () => ({
      today,
      histories: await readStatisticsHistory(today),
    }),
    [today],
  )
  const history = useMemo(
    () => (source?.today === today ? statisticsHistory(source.histories, today) : undefined),
    [source, today],
  )
  return useMemo(
    () =>
      history && {
        history,
        stats: periodStatistics(history, period, anchor),
      },
    [history, period, anchor],
  )
}
