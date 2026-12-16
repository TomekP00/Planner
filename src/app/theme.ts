const themeKey = 'daily.theme'
export type Theme = 'light' | 'dark'
const listeners = new Set<() => void>()

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export function subscribeTheme(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function applyTheme(dark: boolean) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  const color = getComputedStyle(document.documentElement).getPropertyValue('--background')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color.trim())
  listeners.forEach((listener) => listener())
}

function onStorage(event: StorageEvent) {
  if (event.key === themeKey) applyTheme(event.newValue === 'dark')
}

export function initializeTheme() {
  let dark = false
  try {
    dark = localStorage.getItem(themeKey) === 'dark'
  } catch {
    // Browsers can disable storage altogether.
  }
  applyTheme(dark)
  window.addEventListener('storage', onStorage)
}

export function changeTheme(dark: boolean) {
  applyTheme(dark)
  try {
    localStorage.setItem(themeKey, dark ? 'dark' : 'light')
    return true
  } catch {
    // Keep the chosen appearance for this session.
    return false
  }
}
