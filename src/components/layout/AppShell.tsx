import { type ReactNode, useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { usePwa } from '../../app/pwa'
import { AppNotifications } from './AppNotifications'
import { BottomNavigation } from './BottomNavigation'
import styles from './AppShell.module.scss'

export function AppShell({ children }: { children: ReactNode }) {
  const { update } = usePwa()
  const { pathname } = useLocation()
  const content = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    // WebKit can keep the old 100dvh when only the viewport height changes.
    // Keep the scroll area aligned with the fixed controls at normal zoom.
    const root = document.documentElement
    function fit() {
      if (window.visualViewport && window.visualViewport.scale !== 1) return
      if (root.clientHeight !== window.innerHeight)
        root.style.setProperty('--viewport-height', window.innerHeight + 'px')
      else root.style.removeProperty('--viewport-height')
    }
    fit()
    window.addEventListener('resize', fit)
    return () => {
      window.removeEventListener('resize', fit)
      root.style.removeProperty('--viewport-height')
    }
  }, [])

  useLayoutEffect(() => {
    if (content.current) content.current.scrollTop = 0
    content.current?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <div className={styles.shell}>
      <main className={styles.main} ref={content} tabIndex={-1}>
        <div className={styles.page}>
          <AppNotifications />
          <div inert={update === 'applying'} aria-busy={update === 'applying'}>
            {children}
          </div>
        </div>
      </main>
      <div inert={update === 'applying'}>
        <BottomNavigation />
      </div>
    </div>
  )
}
