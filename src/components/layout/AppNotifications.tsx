import { useEffect, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { applyUpdate, postponeUpdate, usePwa } from '../../app/pwa'
import { db } from '../../database/db'
import { Button, Card } from '../ui'
import styles from './AppNotifications.module.scss'

export function AppNotifications() {
  const { update, message } = usePwa()
  const warning = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (message) warning.current?.scrollIntoView?.({ block: 'center' })
  }, [message])
  const [storage, setStorage] = useState('')
  useEffect(() => {
    function blocked() {
      setStorage(
        'Zamknij pozostałe okna Daily., aby dokończyć aktualizację bazy danych. Nie usuwaj danych witryny.',
      )
    }
    function changed() {
      setStorage(
        'Inne okno aktualizuje bazę danych. Po zakończeniu ponownie otwórz Daily. Nie usuwaj danych witryny.',
      )
    }
    function ready() {
      setStorage('')
    }
    db.on('blocked', blocked)
    db.on('versionchange', changed)
    db.on('ready', ready, true)
    return () => {
      db.on.blocked.unsubscribe(blocked)
      db.on.versionchange.unsubscribe(changed)
      db.on.ready.unsubscribe(ready)
    }
  }, [])
  const applying = update === 'applying'
  return (
    <>
      {storage && (
        <p className={styles.help} role="alert">
          {storage}
        </p>
      )}
      {(update === 'available' || applying) && (
        <Card className={styles.panel}>
          <div role="status" aria-live="polite">
            <strong>
              <RefreshCw aria-hidden size={18} /> Dostępna aktualizacja
            </strong>
            <p>{applying ? 'Aktualizowanie…' : 'Nowa wersja Daily. jest gotowa.'}</p>
            {message && <p ref={warning}>{message}</p>}
          </div>
          <div className={styles.actions}>
            <Button onClick={applyUpdate} disabled={applying}>
              Aktualizuj teraz
            </Button>
            <Button variant="secondary" onClick={postponeUpdate} disabled={applying}>
              Później
            </Button>
          </div>
        </Card>
      )}
    </>
  )
}
