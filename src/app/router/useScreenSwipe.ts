import { useRef, type TouchEvent } from 'react'
import { useNavigate } from 'react-router'
import { routes } from './routes'

const edge = 24
const excluded =
  'dialog, form, input, textarea, select, [contenteditable], [role="slider"], [data-no-swipe]'
const blocked = () =>
  (window.visualViewport?.scale ?? 1) !== 1 ||
  !!document.querySelector('dialog[open], [data-dnd-dragging], [data-dragging="true"]')

type Swipe = {
  index: number
  id: number
  x: number
  y: number
  start: number
  direction: number
}

export function useScreenSwipe(index: number, disabled: boolean) {
  const navigate = useNavigate()
  const swipe = useRef<Swipe | null>(null)

  function cancel() {
    swipe.current = null
  }

  function start(event: TouchEvent) {
    cancel()
    const finger = event.touches[0]
    if (
      disabled ||
      index < 0 ||
      !finger ||
      event.touches.length !== 1 ||
      finger.clientX <= edge ||
      finger.clientX >= window.innerWidth - edge ||
      !(event.target instanceof Element) ||
      event.target.closest(excluded) ||
      blocked()
    )
      return
    swipe.current = {
      index,
      id: finger.identifier,
      x: finger.clientX,
      y: finger.clientY,
      start: event.timeStamp,
      direction: 0,
    }
  }

  function track(event: TouchEvent) {
    const gesture = swipe.current
    if (!gesture) return
    const finger = event.changedTouches[0]
    if (
      gesture.index !== index ||
      !finger ||
      finger.identifier !== gesture.id ||
      event.touches.length > 1
    )
      return cancel()
    const dx = gesture.x - finger.clientX
    const dy = gesture.y - finger.clientY
    const distance = Math.abs(dx)
    const ended = event.type === 'touchend'
    if (ended) cancel()

    // Once the finger commits to a scroll or reverses direction, ignore the rest.
    if (Math.max(distance, Math.abs(dy)) < 10) return
    if (distance < Math.abs(dy) * 1.75) return cancel()
    gesture.direction ||= Math.sign(dx)
    if (gesture.direction !== Math.sign(dx)) return cancel()
    if (!ended || disabled || event.touches.length || blocked()) return

    const elapsed = event.timeStamp - gesture.start
    const flick = distance >= 44 && elapsed > 0 && distance / elapsed >= 0.55
    const target = routes[index + gesture.direction]
    if (target && (distance >= 72 || flick)) void navigate(target.path)
  }

  // Passive touch listeners leave scrolling, pinch zoom and native edge gestures alone.
  return {
    onTouchStartCapture: start,
    onTouchMoveCapture: track,
    onTouchEndCapture: track,
    onTouchCancelCapture: cancel,
  }
}
