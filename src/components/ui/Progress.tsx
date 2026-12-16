import styles from './Progress.module.scss'

type ProgressProps = {
  label: string
  value: number
  max: number
}

export function ProgressBar({ label, value, max }: ProgressProps) {
  return <progress className={styles.bar} aria-label={label} max={max} value={value} />
}

export function SegmentedProgress({ label, value, max }: ProgressProps) {
  return (
    <div
      className={styles.segments}
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.min(value, max)}
      aria-valuetext={`${value} z ${max}`}
      aria-valuemax={max}
      aria-valuemin={0}
    >
      {Array.from({ length: max }, (_, index) => (
        <span key={index} data-filled={index < value} />
      ))}
    </div>
  )
}
