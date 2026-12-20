import { FloatingLayer } from '../../components/layout/ScreenTransition'
import { Component, type ReactNode } from 'react'
import { Button, SectionHeader } from '../../components/ui'
import { db } from '../../database/db'
import { removeOccurrenceException } from '../../database/repositories/schedules'
import type { Activity } from '../../domain/activities/models'
import type { LocalDate } from '../../utils/localDate'
import type { Notice, useActivityActions } from './useActivityActions'
import styles from './TodayPage.module.scss'

export class PlannerBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false, retrying: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  async retry() {
    this.setState({ retrying: true })
    try {
      // A failed initial open can leave Dexie's automatic opening disabled.
      await db.open()
      this.setState({ failed: false, retrying: false })
    } catch {
      this.setState({ retrying: false })
    }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className={styles.failure} role="alert">
        <p>
          Nie udało się odczytać planu. Sprawdź dostęp do pamięci przeglądarki i zamknij pozostałe
          okna Daily. Nie usuwaj danych witryny.
        </p>
        <Button onClick={() => this.retry()} disabled={this.state.retrying}>
          {this.state.retrying ? 'Wczytywanie…' : 'Spróbuj ponownie'}
        </Button>
      </div>
    )
  }
}

export function PlannerNotice({ notice }: { notice?: Notice }) {
  if (!notice) return null
  return (
    <FloatingLayer>
      <div role={notice.error ? 'alert' : 'status'} className={styles.notice}>
        {notice.message}
      </div>
    </FloatingLayer>
  )
}

export function SkippedTasks({
  skipped,
  date,
  busy,
  run,
}: {
  skipped: Activity[]
  date: LocalDate
} & Pick<ReturnType<typeof useActivityActions>, 'busy' | 'run'>) {
  if (!skipped.length) return null
  return (
    <section>
      <SectionHeader title="Pominięte" count={skipped.length} />
      {skipped.map(({ id, name }) => (
        <div key={id} className={styles.skipped}>
          <span>{name}</span>
          <Button
            variant="secondary"
            aria-label={`Przywróć: ${name}`}
            disabled={busy.has(id)}
            onClick={() =>
              run(id, () => removeOccurrenceException(id, date), 'Przywrócono zadanie.')
            }
          >
            Przywróć
          </Button>
        </div>
      ))}
    </section>
  )
}
