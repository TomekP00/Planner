import { useSyncExternalStore } from 'react'
import type { registerSW as register } from 'virtual:pwa-register'
import { busy, whenSafe } from './updateSafety'

type InstallEvent = Event & { prompt: () => Promise<unknown> }
type State = {
  standalone: boolean
  install?: InstallEvent
  offline: 'unknown' | 'ready' | 'unavailable'
  update: 'none' | 'available' | 'later' | 'applying'
  message?: string
}

let state: State = { standalone: false, offline: 'unknown', update: 'none' }
const listeners = new Set<() => void>()
function subscribe(callback: () => void) {
  listeners.add(callback)
  return () => {
    listeners.delete(callback)
  }
}
function snapshot() {
  return state
}
export function usePwa() {
  return useSyncExternalStore(subscribe, snapshot)
}
function change(patch: Partial<State>) {
  state = { ...state, ...patch }
  listeners.forEach((callback) => callback())
}

export function isStandalone(display: boolean) {
  return display || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

export function isAppleMobile() {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

export async function promptInstall() {
  const event = state.install
  if (!event || state.standalone) return
  change({ install: undefined })
  await event.prompt()
}

const laterKey = 'daily.postponed'
let registration: ServiceWorkerRegistration | undefined
let offered: ServiceWorker | null = null
let activate: ReturnType<typeof register>
let controlled = false

function postponed(value?: boolean) {
  try {
    if (value === true) sessionStorage.setItem(laterKey, '1')
    if (value === false) sessionStorage.removeItem(laterKey)
    return sessionStorage.getItem(laterKey) === '1'
  } catch {
    return false
  }
}

function inspectWaiting() {
  const worker = registration?.waiting
  if (!worker || !registration?.active || worker === offered) return
  offered = worker
  change({ update: postponed() ? 'later' : 'available', message: undefined })
}

function watchInstall() {
  const worker = registration?.installing
  if (!worker) return
  worker.addEventListener('statechange', () => {
    if (worker.state === 'installed' && registration?.active) {
      // A new installation supersedes a previously postponed worker.
      postponed(false)
      inspectWaiting()
    }
    if (worker.state === 'redundant' && !registration?.active) change({ offline: 'unavailable' })
  })
}

function controllerChanged() {
  const controller = navigator.serviceWorker.controller
  if (!controller) return
  change({ offline: 'ready' })
  if (controlled && state.update !== 'applying') {
    // Another tab activated the update. Never reload this tab behind its user.
    offered = controller
    change({ update: state.update === 'later' ? 'later' : 'available' })
  }
  controlled = true
}

export function initializePwa(registerSW: typeof register) {
  const mode = window.matchMedia('(display-mode: standalone)')
  function syncMode() {
    change({ standalone: isStandalone(mode.matches) })
  }
  syncMode()
  mode.addEventListener('change', syncMode)
  window.addEventListener('beforeinstallprompt', (event) => {
    if (state.standalone || !('prompt' in event) || typeof event.prompt !== 'function') return
    event.preventDefault()
    change({ install: event as InstallEvent })
  })
  window.addEventListener('appinstalled', () => change({ install: undefined }))

  if (!import.meta.env.PROD) return
  let service: ServiceWorkerContainer
  try {
    service = navigator.serviceWorker
  } catch {
    change({ offline: 'unavailable' })
    return
  }
  if (!service) {
    change({ offline: 'unavailable' })
    return
  }
  controlled = !!service.controller
  service.addEventListener('controllerchange', controllerChanged)
  activate = registerSW({
    immediate: true,
    onNeedRefresh: inspectWaiting,
    // Activation and reload are explicitly coordinated below, including in other tabs.
    onNeedReload: () => {
      /* Only applyUpdate may reload this window. */
    },
    onRegisterError: () => change({ offline: 'unavailable' }),
    onRegisteredSW(_url, reg) {
      if (!reg) return
      registration = reg
      if (!reg.waiting) postponed(false)
      if (reg.active && service.controller) change({ offline: 'ready' })
      inspectWaiting()
      watchInstall()
      reg.addEventListener('updatefound', watchInstall)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && !reg.installing) {
          void reg.update().catch(() => {
            /* The cached app remains usable offline. */
          })
        }
      })
    },
  })
}

export function postponeUpdate() {
  if (state.update !== 'available') return
  postponed(true)
  change({ update: 'later', message: undefined })
}

function takeControl(worker: ServiceWorker) {
  const service = navigator.serviceWorker
  if (service.controller === worker) return Promise.resolve()
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(failed, 12000)
    function cleanup() {
      window.clearTimeout(timer)
      service.removeEventListener('controllerchange', check)
      worker.removeEventListener('statechange', check)
    }
    function failed() {
      cleanup()
      reject(new Error('Worker activation failed'))
    }
    function check() {
      if (worker.state === 'redundant') return failed()
      if (service.controller !== worker || worker.state !== 'activated') return
      cleanup()
      resolve()
    }
    service.addEventListener('controllerchange', check)
    worker.addEventListener('statechange', check)
    void activate().catch(failed)
  })
}

export async function applyUpdate() {
  if (!offered || state.update === 'applying') return
  const worker = offered
  change({ update: 'applying', message: undefined })
  try {
    const ran = await whenSafe(async () => {
      await takeControl(worker)
      if (busy()) throw new Error('Pending work')
      postponed(false)
      window.location.reload()
    })
    if (!ran)
      change({
        update: 'available',
        message: 'Najpierw zakończ zapis i zamknij otwarte formularze we wszystkich oknach Daily.',
      })
  } catch {
    change({
      update: 'available',
      message: 'Nie udało się zastosować aktualizacji. Spróbuj ponownie.',
    })
  }
}
