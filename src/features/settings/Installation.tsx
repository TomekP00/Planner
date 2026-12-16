import { useState } from 'react'
import { Download, Share } from 'lucide-react'
import { applyUpdate, isAppleMobile, promptInstall, usePwa } from '../../app/pwa'
import { Button, Card, SectionHeader } from '../../components/ui'
import styles from './SettingsPage.module.scss'

export function Installation() {
  const { standalone, install } = usePwa()
  const [failed, setFailed] = useState(false)
  const apple = isAppleMobile()
  if (standalone || (!apple && !install && !failed)) return null
  return (
    <section>
      <SectionHeader title="Instalacja" />
      <Card className={styles.install}>
        {apple ? (
          <>
            <strong>
              <Share size={18} aria-hidden />
              Dodaj Daily. do ekranu początkowego
            </strong>
            <ol>
              <li>Otwórz Daily. w Safari.</li>
              <li>Otwórz menu udostępniania.</li>
              <li>Wybierz „Dodaj do ekranu początkowego”.</li>
              <li>Potwierdź dodanie aplikacji.</li>
            </ol>
            <p>
              Jeśli masz już dane w Safari, zapisz kopię przed instalacją. Aplikacja może korzystać
              z osobnej pamięci.
            </p>
          </>
        ) : (
          install && (
            <Button
              variant="secondary"
              onClick={() => {
                setFailed(false)
                void promptInstall().catch(() => setFailed(true))
              }}
            >
              <Download size={18} aria-hidden /> Zainstaluj Daily.
            </Button>
          )
        )}
        {failed && (
          <p role="alert">Nie udało się rozpocząć instalacji. Sprawdź menu przeglądarki.</p>
        )}
      </Card>
    </section>
  )
}

export function OfflineStatus() {
  const { offline, update } = usePwa()
  return (
    <>
      <p>Daily. nie przesyła Twojej historii na serwer.</p>
      {offline === 'ready' && <p>Planer jest gotowy do pracy offline.</p>}
      {offline === 'unavailable' && (
        <p>
          Nie udało się przygotować aplikacji do pracy offline. Sprawdź połączenie i dostęp do
          pamięci witryny, a następnie odśwież stronę.
        </p>
      )}
      {update === 'later' && (
        <Button variant="secondary" onClick={applyUpdate}>
          Aktualizuj teraz
        </Button>
      )}
    </>
  )
}
