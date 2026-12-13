import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import styles from './Surfaces.module.scss'

export function Card({ className = '', ...props }: ComponentPropsWithoutRef<'div'>) {
  return <div className={`${styles.card} ${className}`} {...props} />
}

export function Badge({ children }: { children: ReactNode }) {
  return <span className={styles.badge}>{children}</span>
}

type SectionHeaderProps = {
  title: string
  count?: number
  action?: ReactNode
}

export function SectionHeader({ title, count, action }: SectionHeaderProps) {
  return (
    <header className={styles.section}>
      <h2>{title}</h2>
      {count !== undefined && <Badge>{count}</Badge>}
      {action && <div className={styles.action}>{action}</div>}
    </header>
  )
}

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  children?: ReactNode
}

export function EmptyState({ icon: Icon, title, children }: EmptyStateProps) {
  return (
    <Card className={styles.empty}>
      <Icon size={28} aria-hidden="true" />
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </Card>
  )
}
