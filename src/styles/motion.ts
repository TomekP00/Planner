// Motion uses seconds. Match the shared CSS durations and ease-out curve.
const ease = [0.2, 0.8, 0.2, 1] as const

export const fast = { duration: 0.14, ease }
export const standard = { duration: 0.24, ease }
export const sheetOpen = { duration: 0.32, ease }
export const sheetClose = { duration: standard.duration, ease: 'easeIn' } as const
export const stepResize = {
  duration: fast.duration * 1000,
  easing: 'cubic-bezier(' + ease.join(',') + ')',
}
export const instant = { duration: 0 }
