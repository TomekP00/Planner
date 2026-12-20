import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react'
import { standard } from '../../styles/motion'
import styles from './AppShell.module.scss'

const FloatingTarget = createContext<HTMLDivElement | null>(null)

// Transformed ancestors would make fixed controls move with the page.
export function FloatingLayer({ children }: { children: ReactNode }) {
  const target = useContext(FloatingTarget)
  const present = useIsPresent()
  return target && present ? createPortal(children, target) : null
}

type ScreenProps = {
  children: ReactNode
  scroll: RefObject<number>
}

function Screen({ children, scroll, direction }: ScreenProps & { direction: number }) {
  const present = useIsPresent()
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    // The main scroller resets for the new route. Keep the old view where it was.
    if (!present && ref.current) ref.current.style.top = -scroll.current + 'px'
  }, [present, scroll])
  return (
    <motion.div
      className={styles.screen}
      ref={ref}
      aria-hidden={!present}
      inert={!present}
      initial={{ x: direction * 20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit="leave"
      variants={{ leave: (step: number) => ({ x: -step * 20, opacity: 0 }) }}
      transition={standard}
    >
      {children}
    </motion.div>
  )
}

export function ScreenTransition({ index, children, scroll }: ScreenProps & { index: number }) {
  const reduced = useReducedMotion()
  const [target, setTarget] = useState<HTMLDivElement | null>(null)
  // Only a change of screen starts a transition. A quick return during exit
  // also gets a fresh page, including Today's current local date.
  const [transition, setTransition] = useState({ index, direction: 0, key: 0 })
  if (index !== transition.index) {
    setTransition({
      index,
      direction: Math.sign(index - transition.index),
      key: transition.key + 1,
    })
  }

  return (
    <FloatingTarget.Provider value={target}>
      <div className={styles.stage}>
        {reduced ? (
          children
        ) : (
          <AnimatePresence initial={false} custom={transition.direction}>
            <Screen key={transition.key} direction={transition.direction} scroll={scroll}>
              {children}
            </Screen>
          </AnimatePresence>
        )}
      </div>
      <div ref={setTarget} />
    </FloatingTarget.Provider>
  )
}
