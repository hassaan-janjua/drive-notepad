import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

const applyDestinationSize = () => {
  const params = new URLSearchParams(window.location.search)
  const width = params.get('destinationWidth') || params.get('destWidth') || params.get('width')
  const height = params.get('destinationHeight') || params.get('destHeight') || params.get('height')

  if (width || height) {
    const parsedWidth = width ? parseInt(width, 10) : window.innerWidth
    const parsedHeight = height ? parseInt(height, 10) : window.innerHeight

    if (!Number.isNaN(parsedWidth) && !Number.isNaN(parsedHeight)) {
      document.documentElement.style.setProperty('--app-width', `${parsedWidth}px`)
      document.documentElement.style.setProperty('--app-height', `${parsedHeight}px`)

      try {
        window.resizeTo(parsedWidth, parsedHeight)
        if (import.meta.env.DEV) {
          console.log('[WindowSize] resized app window to', parsedWidth, parsedHeight)
        }
      } catch (err) {
        if (import.meta.env.DEV) {
          console.warn('[WindowSize] unable to resize window programmatically', err)
        }
      }
    }
  }
}

applyDestinationSize()

window.addEventListener('unhandledrejection', (event) => {
  const message = event?.reason?.message || String(event?.reason)
  const isKnownAuthPopupWarning = typeof message === 'string'
    && message.includes('A listener indicated an asynchronous response by returning true')

  if (isKnownAuthPopupWarning) {
    event.preventDefault()
    if (import.meta.env.DEV) {
      console.warn('Suppressed known browser auth popup warning:', message)
    }
    return
  }

  console.error('Unhandled promise rejection:', event.reason)
})

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
