import { useEffect, useRef, useState } from 'react'
import { Download, FileJson, Share2 } from 'lucide-react'
import {
  downloadBackup,
  exportFile,
  rememberExport,
  resetData,
  restoreBackup,
  supportsFileShare,
} from '../../app/transfers'
import { BottomSheet, Button, Checkbox, ConfirmDialog, TextInput } from '../../components/ui'
import { resetPhrase } from '../../database/repositories/data'
import { DatabaseBusyError } from '../../database/repositories/writes'
import { backupCounts, maxBackupBytes, type Backup } from '../../domain/backup/format'
import { BackupError, readBackupFile } from '../../domain/backup/validation'
import { RecordCounts, displayTime } from './StorageSheet'
import styles from './Data.module.scss'

export type Transfer = 'import' | 'export' | 'reset'
type Props = {
  mode: Transfer
  hasData: boolean
  onExport: (time: string) => void
  onClose: () => void
  onDone: (message: string, error?: boolean) => void
}

function ExportPanel({
  onExport,
  setBusy,
}: {
  onExport: Props['onExport']
  setBusy: (busy: boolean) => void
}) {
  const [file, setFile] = useState<File>()
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [sending, setSending] = useState(false)
  const sendingRef = useRef(false)
  useEffect(() => {
    // Prepare before the user's tap so native sharing keeps its user activation.
    let current = true
    void exportFile()
      .then((result) => {
        if (current) setFile(result)
      })
      .catch(() => {
        if (current) setError('Nie udało się przygotować kopii. Zamknij okno i spróbuj ponownie.')
      })
    return () => {
      current = false
    }
  }, [])

  async function send(share: boolean) {
    if (!file || sendingRef.current) return
    sendingRef.current = true
    setSending(true)
    setBusy(true)
    setStatus('')
    setError('')
    try {
      if (share) await navigator.share({ files: [file] })
      else downloadBackup(file)
      const { time, persisted } = rememberExport()
      onExport(time)
      setStatus('Rozpoczęto eksport. Sprawdź, czy plik został zapisany.')
      if (!persisted) setError('Nie udało się zapisać daty eksportu na tym urządzeniu.')
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError')
        setStatus('Anulowano udostępnianie.')
      else
        setError(
          share
            ? 'Nie udało się udostępnić pliku. Spróbuj go pobrać.'
            : 'Nie udało się rozpocząć pobierania.',
        )
    } finally {
      setBusy(false)
      setSending(false)
      sendingRef.current = false
    }
  }

  return (
    <div className={styles.stack}>
      {!file && !error && <p role="status">Przygotowywanie kopii…</p>}
      {file && (
        <>
          <strong className={styles.file}>{file.name}</strong>
          <p>
            Kopia zawiera wszystkie aktywności, historię, kategorie i ustawienia. Plik nie jest
            szyfrowany. Zapisz go w bezpiecznym miejscu.
          </p>
          {file.size > maxBackupBytes && (
            <p role="alert">
              Kopia przekracza limit importu 20 MiB. Ta wersja Daily. nie będzie mogła jej
              przywrócić.
            </p>
          )}
          <Button disabled={sending} onClick={() => send(false)}>
            <Download size={19} aria-hidden="true" />
            Pobierz plik JSON
          </Button>
          {supportsFileShare(file) && (
            <Button variant="secondary" disabled={sending} onClick={() => send(true)}>
              <Share2 size={19} aria-hidden="true" />
              Udostępnij plik
            </Button>
          )}
        </>
      )}
      {status && <p role="status">{status}</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}

export function TransferSheet({ mode, hasData, onClose, onDone, onExport }: Props) {
  const [exporting, setExporting] = useState(mode === 'export')
  const [backup, setBackup] = useState<Backup>()
  const [progress, setProgress] = useState<number>()
  const [accepted, setAccepted] = useState(false)
  const [phrase, setPhrase] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const input = useRef<HTMLInputElement>(null)
  const reset = mode === 'reset'

  async function run(action: () => Promise<void>) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (error) {
      setConfirming(false)
      if (error instanceof BackupError) setError(error.message)
      else if (error instanceof DatabaseBusyError)
        setError('Trwa zapis danych w innym oknie. Spróbuj ponownie.')
      else setError('Nie udało się wykonać operacji. Dane pozostały bez zmian.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function restore() {
    if (!backup || (hasData && !accepted)) return
    void run(async () => {
      setProgress(undefined)
      const saved = await restoreBackup(backup, accepted, setProgress)
      onDone(
        saved
          ? 'Przywrócono dane z kopii.'
          : 'Dane przywrócono. Motyw zmieniono tylko na tę sesję.',
        !saved,
      )
    })
  }
  function erase() {
    if (phrase !== resetPhrase || !confirming) return
    void run(async () => {
      const cleared = await resetData(phrase)
      onDone(
        cleared
          ? 'Usunięto dane. Motyw pozostał bez zmian.'
          : 'Usunięto dane z bazy. Nie udało się usunąć daty eksportu.',
        !cleared,
      )
    })
  }
  function back() {
    setExporting(false)
  }
  const title = exporting
    ? 'Eksportuj dane'
    : reset
      ? 'Usuń wszystkie dane'
      : backup
        ? 'Podgląd kopii'
        : 'Importuj dane'
  return (
    <>
      <BottomSheet
        title={title}
        open
        busy={busy}
        onClose={onClose}
        onBack={exporting && mode !== 'export' ? back : undefined}
      >
        {exporting ? (
          <ExportPanel onExport={onExport} setBusy={setBusy} />
        ) : (
          <div className={styles.stack}>
            {reset ? (
              <>
                <strong className={styles.warning}>
                  Usuniesz wszystkie aktywności, archiwum, historię, kategorie i ustawienia planera.
                </strong>
                <p>Bez kopii zapasowej nie można tego cofnąć. Motyw pozostanie bez zmian.</p>
              </>
            ) : backup ? (
              <>
                <dl className={styles.facts}>
                  <dt>Utworzono</dt>
                  <dd>{displayTime(backup.exportedAt)}</dd>
                  <dt>Wersja Daily.</dt>
                  <dd>{backup.appVersion}</dd>
                  <RecordCounts counts={backupCounts(backup.data)} />
                  <dt>Motyw</dt>
                  <dd>{backup.preferences.theme === 'dark' ? 'Ciemny' : 'Jasny'}</dd>
                </dl>
                <strong className={styles.warning}>
                  Import zastąpi aktualne dane danymi z kopii zapasowej.
                </strong>
                <p>Nie łączymy historii. Bez osobnej kopii nie odzyskasz obecnych danych.</p>
              </>
            ) : (
              <>
                <p>
                  Wybierz kopię zapasową Daily. w formacie JSON (do 20 MiB). Sprawdzimy plik i
                  pokażemy podsumowanie przed importem.
                </p>
                <input
                  ref={input}
                  hidden
                  type="file"
                  accept=".json,application/json"
                  aria-label="Plik kopii zapasowej"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    event.target.value = ''
                    if (file) void run(async () => setBackup(await readBackupFile(file)))
                  }}
                />
                <Button disabled={busy} onClick={() => input.current?.click()}>
                  <FileJson size={19} aria-hidden="true" />
                  Wybierz plik JSON
                </Button>
              </>
            )}
            {(reset || backup) && (
              <>
                <Button variant="secondary" disabled={busy} onClick={() => setExporting(true)}>
                  <Download size={18} aria-hidden="true" />
                  Eksportuj obecne dane
                </Button>
                {reset ? (
                  <TextInput
                    label={'Aby kontynuować, wpisz ' + resetPhrase}
                    value={phrase}
                    enterKeyHint="done"
                    autoCapitalize="characters"
                    spellCheck={false}
                    autoComplete="off"
                    disabled={busy}
                    onChange={(event) => setPhrase(event.target.value)}
                  />
                ) : (
                  hasData && (
                    <Checkbox
                      checked={accepted}
                      disabled={busy}
                      onChange={(event) => setAccepted(event.target.checked)}
                      label="Mam osobną kopię obecnych danych lub świadomie rezygnuję z jej zapisania."
                    />
                  )
                )}
                <div className={styles.actions}>
                  <Button variant="secondary" disabled={busy} onClick={onClose}>
                    Anuluj
                  </Button>
                  {reset ? (
                    <Button
                      variant="danger"
                      disabled={busy || phrase !== resetPhrase}
                      onClick={() => setConfirming(true)}
                    >
                      Dalej
                    </Button>
                  ) : (
                    <Button
                      variant="danger"
                      disabled={busy || (hasData && !accepted)}
                      onClick={restore}
                    >
                      Zastąp dane
                    </Button>
                  )}
                </div>
              </>
            )}
            {busy && (
              <p role="status">
                {backup || reset ? 'Zapisywanie…' : 'Sprawdzanie pliku…'}
                {backup && progress !== undefined && ` ${progress}% · Pozostaw aplikację otwartą.`}
              </p>
            )}
            {error && <p role="alert">{error}</p>}
          </div>
        )}
      </BottomSheet>
      {confirming && (
        <ConfirmDialog
          title="Usunąć wszystkie dane?"
          open
          busy={busy}
          description="Wszystkie aktywności i ich historia zostaną trwale usunięte z urządzenia. Bez kopii nie można tego cofnąć."
          confirmLabel="Usuń wszystkie dane"
          onConfirm={erase}
          onClose={() => setConfirming(false)}
        />
      )}
    </>
  )
}
