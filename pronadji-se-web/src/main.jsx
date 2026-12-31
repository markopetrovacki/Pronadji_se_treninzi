import '@fontsource/oswald/latin-400.css'
import '@fontsource/oswald/latin-500.css'
import '@fontsource/oswald/latin-700.css'
import '@fontsource/oswald/latin-ext-400.css'
import '@fontsource/oswald/latin-ext-500.css'
import '@fontsource/oswald/latin-ext-700.css'
import './index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App.jsx'
import { AuthProvider } from './auth.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { UnreadProvider } from './unread.jsx'

// Posle objavljivanja nove verzije, otvoren tab traži fajlove kojih više nema. Tada se stranica osveži,
// ali najviše jednom u minutu, da ne bi ušla u krug ako je problem u nečem drugom.
window.addEventListener('vite:preloadError', (event) => {
  try {
    if (Date.now() - Number(sessionStorage.getItem('osvezeno')) < 60_000) return
    sessionStorage.setItem('osvezeno', Date.now())
  } catch {
    return
  }
  event.preventDefault()
  window.location.reload()
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <UnreadProvider>
            <App />
          </UnreadProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
