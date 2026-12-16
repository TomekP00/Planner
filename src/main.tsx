import { registerSW } from 'virtual:pwa-register'
import { initializePwa } from './app/pwa'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './App'
import { initializeTheme } from './app/theme'
import './styles/global.scss'

initializeTheme()
initializePwa(registerSW)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
