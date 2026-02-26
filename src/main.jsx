import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'

// ── Storage shim ────────────────────────────────────────────────────────────
// The app uses window.storage (Claude artifact API).
// This shim maps it to localStorage so it works on any machine.
window.storage = {
  get: async (key) => {
    const value = localStorage.getItem('pia::' + key)
    if (value === null) throw new Error('Key not found: ' + key)
    return { key, value, shared: false }
  },
  set: async (key, value, shared = false) => {
    localStorage.setItem('pia::' + key, value)
    return { key, value, shared }
  },
  delete: async (key) => {
    localStorage.removeItem('pia::' + key)
    return { key, deleted: true, shared: false }
  },
  list: async (prefix = '', shared = false) => {
    const keys = Object.keys(localStorage)
      .filter(k => k.startsWith('pia::' + prefix))
      .map(k => k.replace('pia::', ''))
    return { keys, prefix, shared }
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
