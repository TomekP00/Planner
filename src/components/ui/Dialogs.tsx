import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Button, IconButton } from './Buttons'
import styles from './Dialogs.module.scss'

type DialogProps = {
  open: boolean
  title: string
  onClose: () => void
}

type PanelProps = Omit<DialogProps, 'open'> & {
  sheet?: boolean
  description?: string
  children: ReactNode
}

function Panel({ title, children, sheet = false, description, onClose }: PanelProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const reduceMotion = useReducedMotion()

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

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
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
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
          <h2 id={titleId}>{title}</h2>
          {sheet && <IconButton label="Zamknij" icon={X} onClick={onClose} />}
        </header>
        <div className={styles.content}>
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
            <Button variant="secondary" onClick={props.onClose}>
              Anuluj
            </Button>
            <Button variant="danger" onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
        </Panel>
      )}
    </AnimatePresence>
  )
}
