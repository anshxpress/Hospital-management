/**
 * main.tsx — Application entry point
 *
 * Keeps the initial bundle minimal.
 * All role modules are lazy-loaded from App.tsx via lazyRoutes.ts.
 */
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
