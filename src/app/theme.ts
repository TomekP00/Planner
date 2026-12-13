const themeKey = 'daily.theme'

function applyTheme(dark: boolean) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  const color = getComputedStyle(document.documentElement).getPropertyValue('--background')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color.trim())
}

export function initializeTheme() {
  let dark = false
  try {
    dark = localStorage.getItem(themeKey) === 'dark'
  } catch {
    // Browsers can disable storage altogether.
  }
  applyTheme(dark)
}

export function changeTheme(dark: boolean) {
  applyTheme(dark)
  try {
    localStorage.setItem(themeKey, dark ? 'dark' : 'light')
  } catch {
    // Keep the chosen appearance for this session.
  }
}
