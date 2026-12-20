import { useCallback, useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { protectDialog } from '../../app/updateSafety'
import { usePwa } from '../../app/pwa'
import { ChevronLeft, X } from 'lucide-react'
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react'
import { fast, instant, sheetClose, sheetOpen, stepResize } from '../../styles/motion'
import { Button, IconButton } from './Buttons'
import styles from './Dialogs.module.scss'

type DialogProps = {
  title: string
  onClose: () => void
  onBack?: () => void
  busy?: boolean
}

type PanelProps = DialogProps & {
  sheet?: boolean
  description?: string
  children: ReactNode
}

function Panel({ title, children, sheet = false, description, onClose, onBack, busy }: PanelProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const stepHeight = useRef(0)
  const reduceMotion = useReducedMotion()
  const present = useIsPresent()
  const enter = reduceMotion ? instant : sheet ? sheetOpen : fast
  const leave = reduceMotion ? instant : sheet ? sheetClose : fast
  const { update } = usePwa()

  useLayoutEffect(() => {
    const dialog = ref.current!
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
    dialog.showModal()
    const release = protectDialog()
    dialog.querySelector('button')?.focus({ preventScroll: true })
    viewport?.addEventListener('resize', fitViewport)
    viewport?.addEventListener('scroll', fitViewport)
    return () => {
      viewport?.removeEventListener('resize', fitViewport)
      viewport?.removeEventListener('scroll', fitViewport)
      release()
      dialog.close()
    }
  }, [])

  // A new step replaces only the scrollable body. Remember the outgoing
  // height before React removes it and release the new height after the tween.
  const step = useCallback(
    (body: HTMLDivElement | null) => {
      if (!body) return
      const from = stepHeight.current
      if (from) ref.current?.querySelector('h2')?.focus({ preventScroll: true })
      const to = body.offsetHeight
      if (!reduceMotion && from && to && from !== to) {
        // A temporary keyframe effect leaves no inline height on a live form.
        body.animate([{ height: from + 'px' }, { height: to + 'px' }], stepResize)
      }
      return () => {
        stepHeight.current = body.offsetHeight
      }
    },
    [reduceMotion],
  )

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? `${titleId}-description` : undefined}
      role={sheet ? 'dialog' : 'alertdialog'}
      className={styles.overlay}
      onCancel={(event) => {
        event.preventDefault()
        if (present && !busy) onClose()
      }}
      onClick={(event) => {
        if (present && !busy && event.target === event.currentTarget) onClose()
      }}
    >
      <motion.div
        aria-hidden="true"
        className={styles.backdrop}
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: leave }}
        transition={enter}
      />
      <motion.div
        className={sheet ? styles.sheet : styles.confirm}
        inert={!present}
        initial={reduceMotion ? false : { y: sheet ? '100%' : 12 }}
        animate={{ y: sheet ? '0%' : 0 }}
        exit={{ y: sheet ? '100%' : 12, transition: leave }}
        transition={enter}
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
        <motion.div
          key={title}
          ref={step}
          className={styles.content}
          initial={reduceMotion ? false : { opacity: 0.65 }}
          animate={{ opacity: 1 }}
          transition={reduceMotion ? instant : fast}
        >
          {update === 'available' && (
            <p className={styles.deferred} role="status">
              Aktualizacja poczeka na zakończenie pracy i zamknięcie okna.
            </p>
          )}
          {description && <p id={`${titleId}-description`}>{description}</p>}
          {children}
        </motion.div>
      </motion.div>
    </dialog>
  )
}

// The owner's AnimatePresence must outlive the conditional editor or manager.
export function BottomSheet(props: DialogProps & { children: ReactNode }) {
  return <Panel sheet {...props} />
}

type ConfirmDialogProps = DialogProps & {
  open: boolean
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
