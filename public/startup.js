try {
  if (localStorage.getItem('daily.theme') === 'dark') {
    document.documentElement.dataset.theme = 'dark'
    document.querySelector('meta[name="theme-color"]').content = '#141c18'
  }
} catch {
  // Storage may be unavailable. Keep the default light theme.
}
window.addEventListener(
  'error',
  function (event) {
    if (event.target instanceof HTMLScriptElement && event.target.type === 'module') {
      const message = document.getElementById('startup-error')
      if (message) {
        message.hidden = false
        document.getElementById('loading').hidden = true
      }
    }
  },
  true,
)
