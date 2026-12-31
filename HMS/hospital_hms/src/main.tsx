/**
 * main.tsx — Application entry point
 *
 * Keeps the initial bundle minimal.
 * All role modules are lazy-loaded from App.tsx via lazyRoutes.ts.
 */
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { restoreSession } from './utils/axiosInstance'

localStorage.removeItem('token')
localStorage.removeItem('hms-auth')
async function start() {
  try {
    await restoreSession()
  } catch {
    // An expired or unavailable session starts at the login screen.
  }
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  )
}

void start()
