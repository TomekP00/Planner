import { useEffect, useState } from 'react'
import { persistence, storageEstimate, type Persistence } from '../../app/storage'
import { BottomSheet, Button } from '../../components/ui'
import type { SettingsData } from '../../database/repositories/data'
import styles from './Data.module.scss'

export function displayTime(iso: string) {
  return new Date(iso).toLocaleString('pl-PL', { dateStyle: 'medium', timeStyle: 'short' })
}

export function RecordCounts({ counts }: { counts: SettingsData['counts'] }) {
  return (
    <>
      <dt>W planie</dt>
      <dd>{counts.active}</dd>
      <dt>W archiwum</dt>
      <dd>{counts.archived}</dd>
      <dt>Wykonania</dt>
      <dd>{counts.completions}</dd>
      <dt>Resety serii</dt>
      <dd>{counts.relapses}</dd>
      <dt>Kategorie</dt>
      <dd>{counts.categories}</dd>
    </>
  )
}

const messages = {
  granted: 'Przyznano trwałą pamięć.',
  notGranted: 'Trwała pamięć nie jest włączona.',
  denied: 'Przeglądarka nie przyznała trwałej pamięci.',
  unsupported: 'Przeglądarka nie udostępnia stanu trwałej pamięci.',
  failed: 'Nie udało się uzyskać informacji o trwałej pamięci.',
}

export function StorageSheet({
  counts,
  exported,
  onClose,
}: {
  counts: SettingsData['counts']
  exported?: string
  onClose: () => void
}) {
  const [estimate, setEstimate] = useState<Awaited<ReturnType<typeof storageEstimate>>>()
  const [status, setStatus] = useState<Persistence>()
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let current = true
    void storageEstimate(navigator.storage).then((value) => {
      if (current) setEstimate(value)
    })
    void persistence(navigator.storage).then((value) => {
      if (current) setStatus(value)
    })
    return () => {
      current = false
    }
  }, [])
  async function request() {
    setBusy(true)
    setStatus(await persistence(navigator.storage, true))
    setBusy(false)
  }
  const bytes = estimate?.status === 'available' ? estimate.usage : undefined
  return (
    <BottomSheet title="Pamięć lokalna" open onClose={onClose}>
      <div className={styles.stack}>
        <dl className={styles.facts}>
          <RecordCounts counts={counts} />
          <dt>Ostatni eksport</dt>
          <dd>{exported ? displayTime(exported) : 'Brak'}</dd>
          <dt>Cała witryna (szacunkowo)</dt>
          <dd>
            {bytes !== undefined
              ? new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 }).format(
                  bytes / 1024 / 1024,
                ) + ' MiB'
              : !estimate
                ? '…'
                : estimate.status === 'failed'
                  ? 'Błąd odczytu'
                  : 'Brak danych'}
          </dd>
        </dl>
        <p>Szacunek obejmuje m.in. bazę danych i pamięć podręczną witryny.</p>
        <h3>Trwała pamięć</h3>
        <p role="status">{status ? messages[status] : 'Sprawdzanie…'}</p>
        {status && status !== 'granted' && typeof navigator.storage?.persist === 'function' && (
          <Button onClick={request} disabled={busy}>
            Poproś o trwałą pamięć
          </Button>
        )}
        <p>
          Trwała pamięć może ograniczyć automatyczne usuwanie danych, ale nie zastępuje kopii
          zapasowej. Dane mogą zniknąć po usunięciu aplikacji, wyczyszczeniu pamięci w ustawieniach
          urządzenia lub przeglądarki albo przy zwalnianiu miejsca.
        </p>
        <p>
          Urządzenia nie synchronizują danych. Aby przenieść historię, wyeksportuj kopię i
          zaimportuj ją na drugim urządzeniu.
        </p>
      </div>
    </BottomSheet>
  )
}
