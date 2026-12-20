import { Check, ChevronDown } from 'lucide-react'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import styles from './Fields.module.scss'

type FieldProps = { label: string }
type InputProps = ComponentPropsWithoutRef<'input'>

export function TextInput({ label, ...props }: FieldProps & InputProps) {
  return (
    <label className={styles.field}>
      {label}
      <input type="text" {...props} />
    </label>
  )
}

export function TextArea({ label, ...props }: FieldProps & ComponentPropsWithoutRef<'textarea'>) {
  return (
    <label className={styles.field}>
      {label}
      <textarea rows={3} {...props} />
    </label>
  )
}

export function Select({ label, ...props }: FieldProps & ComponentPropsWithoutRef<'select'>) {
  return (
    <label className={styles.field}>
      {label}
      <span className={styles.select}>
        <select {...props} />
        <ChevronDown size={18} aria-hidden="true" />
      </span>
    </label>
  )
}

type ToggleProps = Omit<InputProps, 'type' | 'role' | 'children'> & { label: ReactNode }

export function Checkbox({ label, ...props }: ToggleProps) {
  return (
    <label className={styles.checkbox}>
      <input {...props} type="checkbox" />
      <span className={styles.check} aria-hidden="true">
        <Check size={16} strokeWidth={3} />
      </span>
      <span>{label}</span>
    </label>
  )
}

export function Switch({ label, ...props }: ToggleProps) {
  return (
    <label className={styles.switch} data-no-swipe="">
      {label}
      <input {...props} type="checkbox" role="switch" />
      <span aria-hidden="true" className={styles.track} />
    </label>
  )
}
