import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { protectDialog } from '../../app/updateSafety'
import { usePwa } from '../../app/pwa'
import { ChevronLeft, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Button, IconButton } from './Buttons'
import styles from './Dialogs.module.scss'

type DialogProps = {
  open: boolean
  title: string
  onClose: () => void
  onBack?: () => void
  busy?: boolean
}

type PanelProps = Omit<DialogProps, 'open'> & {
  sheet?: boolean
  description?: string
  children: ReactNode
}

function Panel({ title, children, sheet = false, description, onClose, onBack, busy }: PanelProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const content = useRef<HTMLDivElement>(null)
  const previousTitle = useRef(title)
  const reduceMotion = useReducedMotion()
  const { update } = usePwa()

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    const release = protectDialog()
    dialog.querySelector('button')?.focus({ preventScroll: true })
    const viewport = window.visualViewport
    function fitViewport() {
      if (!viewport) return
      if (viewport.scale !== 1) {
        dialog.style.removeProperty('height')
        dialog.style.removeProperty('top')
        return
      }
      dialog.style.height = viewport.height + 'px'
      dialog.style.top = viewport.offsetTop + 'px'
      if (
        dialog.contains(document.activeElement) &&
        document.activeElement?.matches('input, textarea, select')
      ) {
        document.activeElement?.scrollIntoView?.({ block: 'nearest' })
      }
    }
    fitViewport()
    viewport?.addEventListener('resize', fitViewport)
    viewport?.addEventListener('scroll', fitViewport)
    return () => {
      viewport?.removeEventListener('resize', fitViewport)
      viewport?.removeEventListener('scroll', fitViewport)
      release()
      dialog.close()
    }
  }, [])

  useLayoutEffect(() => {
    if (previousTitle.current === title) return
    previousTitle.current = title
    if (content.current) content.current.scrollTop = 0
    ref.current?.querySelector('h2')?.focus({ preventScroll: true })
  }, [title])

  return (
    <motion.dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? `${titleId}-description` : undefined}
      role={sheet ? 'dialog' : 'alertdialog'}
      className={styles.overlay}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.16 }}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
      onClick={(event) => {
        if (!busy && event.target === event.currentTarget) onClose()
      }}
    >
      <motion.div
        className={sheet ? styles.sheet : styles.confirm}
        initial={{ y: sheet ? '100%' : 12 }}
        animate={{ y: 0 }}
        exit={{ y: sheet ? '100%' : 12 }}
        transition={{ duration: reduceMotion ? 0 : 0.22, ease: 'easeOut' }}
      >
        <header className={styles.header}>
          {onBack && (
            <IconButton label="Wstecz" icon={ChevronLeft} onClick={onBack} disabled={busy} />
          )}
          <h2 id={titleId} tabIndex={-1}>
            {title}
          </h2>
          {sheet && <IconButton label="Zamknij" icon={X} onClick={onClose} disabled={busy} />}
        </header>
        <div ref={content} className={styles.content}>
          {update === 'available' && (
            <p className={styles.deferred} role="status">
              Aktualizacja poczeka na zakończenie pracy i zamknięcie okna.
            </p>
          )}
          {description && <p id={`${titleId}-description`}>{description}</p>}
          {children}
        </div>
      </motion.div>
    </motion.dialog>
  )
}

export function BottomSheet({ open, children, ...props }: DialogProps & { children: ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <Panel sheet {...props}>
          {children}
        </Panel>
      )}
    </AnimatePresence>
  )
}

type ConfirmDialogProps = DialogProps & {
  description: string
  confirmLabel: string
  onConfirm: () => void
}

export function ConfirmDialog({
  open,
  description,
  confirmLabel,
  onConfirm,
  ...props
}: ConfirmDialogProps) {
  return (
    <AnimatePresence>
      {open && (
        <Panel {...props} description={description}>
          <div className={styles.actions}>
            <Button variant="secondary" onClick={props.onClose} disabled={props.busy}>
              Anuluj
            </Button>
            <Button variant="danger" onClick={onConfirm} disabled={props.busy}>
              {confirmLabel}
            </Button>
          </div>
        </Panel>
      )}
    </AnimatePresence>
  )
}
