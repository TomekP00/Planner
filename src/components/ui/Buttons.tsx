import type { ComponentPropsWithoutRef } from 'react'
import { Plus, type LucideIcon } from 'lucide-react'
import styles from './Buttons.module.scss'

type NativeButton = ComponentPropsWithoutRef<'button'>

type ButtonProps = NativeButton & {
  variant?: 'primary' | 'secondary' | 'danger'
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`${styles.button} ${styles[variant]} ${className}`}
      {...props}
    />
  )
}

type IconButtonProps = Omit<NativeButton, 'children'> & {
  label: string
  icon: LucideIcon
  size?: number
}

export function IconButton({
  label,
  icon: Icon,
  size = 21,
  className = '',
  ...props
}: IconButtonProps) {
  return (
    <button type="button" aria-label={label} className={`${styles.icon} ${className}`} {...props}>
      <Icon aria-hidden="true" size={size} />
    </button>
  )
}

export function FloatingActionButton({
  label,
  className = '',
  ...props
}: Omit<NativeButton, 'children'> & { label: string }) {
  return (
    <button
      type="button"
      className={`${styles.fab} ${className}`}
      data-floating-action=""
      aria-label={label}
      {...props}
    >
      <Plus size={25} aria-hidden="true" />
      <span>{label}</span>
    </button>
  )
}
