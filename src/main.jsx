import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/inter/400.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import '@fontsource/barlow-condensed/800.css'
import './index.css'
import App from './App.jsx'
import { StoreProvider } from './lib/store.js'

// Android/Chrome install prompt: keep it for the Install button
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  window.__a12Install = e
  window.dispatchEvent(new Event('a12-install-ready'))
})

// Ask the browser not to clear this app's data when space runs low
navigator.storage?.persist?.().catch(() => {})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </StrictMode>,
)
