import { useState, type ReactNode } from 'react'
import { Accessibility, Feedback, PointerActivationConstraints, PointerSensor } from '@dnd-kit/dom'
import { DragDropProvider } from '@dnd-kit/react'
import { isSortable, useSortable } from '@dnd-kit/react/sortable'
import { GripVertical } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import type { Activity } from '../../domain/activities/models'
import styles from './Activities.module.scss'

const gripSensor = PointerSensor.configure({
  activationConstraints(event, source) {
    const defaults = PointerSensor.defaults.activationConstraints
    const constraints = typeof defaults === 'function' ? defaults(event, source) : defaults
    // On the dedicated grip, movement can start a drag before the long press fires.
    if (event.pointerType !== 'touch') return constraints
    return [...(constraints ?? []), new PointerActivationConstraints.Distance({ value: 5 })]
  },
})

const accessibility = Accessibility.configure({
  screenReaderInstructions: {
    draggable:
      'Naciśnij spację, aby przenieść aktywność. Użyj strzałek, a następnie spacji, aby upuścić. Escape anuluje przenoszenie.',
  },
  announcements: {
    dragstart: () => 'Rozpoczęto przenoszenie aktywności.',
    dragover: ({ operation }) =>
      isSortable(operation.source) ? 'Pozycja ' + (operation.source.index + 1) : undefined,
    dragend: ({ canceled }) => (canceled ? 'Anulowano przenoszenie.' : 'Zakończono przenoszenie.'),
  },
} satisfies NonNullable<ConstructorParameters<typeof Accessibility>[1]>)

function SortableRow({
  activity,
  index,
  children,
}: {
  activity: Activity
  index: number
  children: ReactNode
}) {
  const reduced = useReducedMotion()
  const { ref, handleRef, isDragging } = useSortable({
    id: activity.id,
    index,
    transition: reduced ? null : { duration: 160 },
  })

  return (
    <li ref={ref} className={styles.row} data-dragging={isDragging}>
      <button
        type="button"
        className={styles.grip}
        data-no-swipe=""
        ref={handleRef}
        aria-roledescription="uchwyt do przenoszenia"
        aria-label={`Przenieś: ${activity.name}`}
      >
        <GripVertical size={18} aria-hidden="true" />
      </button>
      {children}
    </li>
  )
}

type ListProps<T> = {
  items: readonly T[]
  children: (item: T) => ReactNode
  onOrder: (ids: string[]) => Promise<boolean>
  grouped?: boolean
}

export function SortableList<T extends { activity: Activity }>({
  items,
  children,
  onOrder,
  grouped,
}: ListProps<T>) {
  const reduced = useReducedMotion()
  const [revision, resetList] = useState(0)
  const className = grouped ? styles.tasks : styles.cards
  if (items.length === 1)
    return (
      <ul className={className}>
        <li className={styles.row}>{children(items[0]!)}</li>
      </ul>
    )

  return (
    <DragDropProvider
      key={revision}
      sensors={(defaults) =>
        defaults.map((sensor) => (sensor === PointerSensor ? gripSensor : sensor))
      }
      plugins={(defaults) =>
        defaults.map((plugin) => {
          if (plugin === Accessibility) return accessibility
          if (plugin === Feedback && reduced)
            return Feedback.configure({ dropAnimation: null, keyboardTransition: null })
          return plugin
        })
      }
      onDragEnd={async ({ operation, canceled }) => {
        const { source } = operation
        if (canceled || !isSortable(source) || source.initialIndex === source.index) return
        const ids = items.map(({ activity }) => activity.id)
        if (ids[source.initialIndex] !== source.id) {
          resetList((value) => value + 1)
          return
        }
        const [moved] = ids.splice(source.initialIndex, 1)
        ids.splice(source.index, 0, moved!)
        // dnd-kit moves DOM nodes during a drag. A failed write emits no live query
        // change, so restore this section from its last committed rows.
        if (!(await onOrder(ids))) resetList((value) => value + 1)
      }}
    >
      <ul className={className}>
        {items.map((item, index) => (
          <SortableRow key={item.activity.id} activity={item.activity} index={index}>
            {children(item)}
          </SortableRow>
        ))}
      </ul>
    </DragDropProvider>
  )
}
