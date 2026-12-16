import type { ReactNode } from 'react'
import styles from './PageHeader.module.scss'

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
