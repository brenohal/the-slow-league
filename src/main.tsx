import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/fraunces/full.css'
import '@fontsource-variable/inter/index.css'
import './styles/tokens.css'
import './styles/chrome.css'
import './styles/live.css'
import './styles/trackside.css'
import './styles/stage.css'
import './styles/pages.css'
import './styles/overlays.css'
import './styles/heat.css'
import './styles/almanac.css'
import './styles/print.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* offline support is a bonus, not a requirement */
    })
  })
}
