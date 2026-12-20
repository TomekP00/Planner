import { AnimatePresence } from 'motion/react'
import { useState, useSyncExternalStore, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  Archive,
  ChevronRight,
  Download,
  HardDrive,
  Info,
  ListChecks,
  Moon,
  ShieldCheck,
  Sun,
  Tags,
  Trash2,
  Upload,
  type LucideIcon,
} from 'lucide-react'
import { changeTheme, currentTheme, subscribeTheme } from '../../app/theme'
import { lastExport } from '../../app/transfers'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card, SectionHeader, Switch } from '../../components/ui'
import { readSettings } from '../../database/repositories/data'
import { appVersion } from '../../domain/backup/format'
import { useToday } from '../../hooks/useToday'
import { PlannerBoundary, PlannerNotice } from '../planner/PlannerFeedback'
import { useNotice } from '../planner/useActivityActions'
import { ManagementSheet, type Manager } from './ManagementSheet'
import { TransferSheet, type Transfer } from './TransferSheet'
import { StorageSheet, displayTime } from './StorageSheet'
import { Installation, OfflineStatus } from './Installation'
import styles from './SettingsPage.module.scss'

type Panel = Manager | Transfer | 'storage'

function Row({
  icon: Icon,
  label,
  detail,
  value,
  danger,
  onClick,
}: {
  icon: LucideIcon
  label: string
  detail?: string
  value?: ReactNode
  danger?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={styles.row}
      data-danger={danger}
      aria-haspopup="dialog"
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true })
        onClick()
      }}
    >
      <span className={styles.icon}>
        <Icon size={19} aria-hidden="true" />
      </span>
      <span className={styles.label}>
        {label}
        {detail && <small>{detail}</small>}
      </span>
      {value !== undefined && <span className={styles.value}>{value}</span>}
      <ChevronRight size={17} aria-hidden="true" />
    </button>
  )
}

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Ustawienia" />
      <PlannerBoundary>
        <SettingsContent />
      </PlannerBoundary>
    </>
  )
}

function SettingsContent() {
  const today = useToday()
  const data = useLiveQuery(() => readSettings(today), [today])
  const theme = useSyncExternalStore(subscribeTheme, currentTheme)
  const [panel, setPanel] = useState<Panel>()
  const [exported, setExported] = useState(lastExport)
  const [notice, notify] = useNotice()
  const dark = theme === 'dark'
  const ThemeIcon = dark ? Moon : Sun
  function close() {
    setPanel(undefined)
  }
  return (
    <div className={styles.sections}>
      <section>
        <SectionHeader title="Wygląd" />
        <Card className={styles.rows}>
          <div className={styles.row}>
            <span className={styles.icon}>
              <ThemeIcon size={19} aria-hidden="true" />
            </span>
            <Switch
              label={
                <span>
                  Motyw <small>{dark ? 'Ciemny' : 'Jasny'}</small>
                </span>
              }
              aria-label="Tryb ciemny"
              checked={dark}
              onChange={(event) => {
                if (!changeTheme(event.currentTarget.checked))
                  notify({ error: true, message: 'Motyw zmieniono tylko na tę sesję.' })
              }}
            />
          </div>
        </Card>
      </section>
      {!data ? (
        <p role="status">Wczytywanie ustawień…</p>
      ) : (
        <>
          <section>
            <SectionHeader title="Zarządzanie" />
            <Card className={styles.rows}>
              <Row
                icon={ListChecks}
                label="Moje aktywności"
                value={data.counts.active}
                onClick={() => setPanel('active')}
              />
              <Row
                icon={Archive}
                label="Archiwum"
                value={data.counts.archived}
                onClick={() => setPanel('archived')}
              />
              <Row
                icon={Tags}
                label="Kategorie"
                value={data.counts.categories}
                onClick={() => setPanel('categories')}
              />
            </Card>
          </section>
          <section>
            <SectionHeader title="Dane i kopie zapasowe" />
            <Card className={styles.rows}>
              <Row
                icon={Download}
                label="Eksportuj dane"
                detail="Kopia zapasowa w pliku JSON"
                onClick={() => setPanel('export')}
              />
              <Row
                icon={Upload}
                label="Importuj dane"
                detail="Przywróć dane z kopii"
                onClick={() => setPanel('import')}
              />
              <Row icon={HardDrive} label="Pamięć lokalna" onClick={() => setPanel('storage')} />
            </Card>
            <Card className={styles.safety}>
              <ShieldCheck size={20} aria-hidden="true" />
              <div>
                <strong>
                  {exported
                    ? 'Ostatni eksport · ' + displayTime(exported)
                    : 'Nie wykonano jeszcze kopii zapasowej.'}
                </strong>
                <p>
                  Dane są tylko na tym urządzeniu, bez automatycznej synchronizacji. Regularnie
                  eksportuj kopie, aby chronić historię. Plik zawiera prywatne dane i nie jest
                  szyfrowany.
                </p>
              </div>
            </Card>
          </section>
          <Installation />
          <section>
            <SectionHeader title="Informacje" />
            <Card className={styles.info}>
              <div className={styles.row}>
                <span className={styles.icon}>
                  <Info size={19} aria-hidden="true" />
                </span>
                <strong>Daily.</strong>
                <span className={styles.value}>Wersja {appVersion}</span>
              </div>
              <OfflineStatus />
            </Card>
          </section>
          <section>
            <SectionHeader title="Strefa niebezpieczna" />
            <Card className={styles.rows}>
              <Row
                icon={Trash2}
                label="Usuń wszystkie dane"
                danger
                onClick={() => setPanel('reset')}
              />
            </Card>
          </section>
          <AnimatePresence>
            {panel === 'storage' && (
              <StorageSheet
                key="storage"
                onClose={close}
                counts={data.counts}
                exported={exported}
              />
            )}
            {(panel === 'active' || panel === 'archived' || panel === 'categories') && (
              <ManagementSheet
                key={panel}
                manager={panel}
                data={data}
                today={today}
                onClose={close}
              />
            )}
            {(panel === 'export' || panel === 'import' || panel === 'reset') && (
              <TransferSheet
                key={panel}
                mode={panel}
                hasData={data.hasData}
                onClose={close}
                onExport={setExported}
                onDone={(message, error) => {
                  if (panel === 'reset') setExported(lastExport())
                  close()
                  notify({ message, error })
                }}
              />
            )}
          </AnimatePresence>
        </>
      )}
      <PlannerNotice notice={notice} />
    </div>
  )
}
