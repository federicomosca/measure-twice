import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { installCrashLogging } from './lib/crashLog'
import { applyDocumentLanguage } from './lib/i18n'
import './index.css'

installCrashLogging()
applyDocumentLanguage()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
