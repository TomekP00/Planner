import { type ReactNode, useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { BottomNavigation } from './BottomNavigation'
import styles from './AppShell.module.scss'

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const content = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    if (content.current) content.current.scrollTop = 0
    content.current?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <>
      <main className={styles.main} ref={content} tabIndex={-1}>
        <div className={styles.page}>{children}</div>
      </main>
      <BottomNavigation />
    </>
  )
}

type PageHeaderProps = {
  title: string
  eyebrow?: ReactNode
  action?: ReactNode
}

export function PageHeader({ title, eyebrow, action }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <div>
        {eyebrow && <div className={styles.eyebrow}>{eyebrow}</div>}
        <h1>{title}</h1>
      </div>
      {action}
    </header>
  )
}
