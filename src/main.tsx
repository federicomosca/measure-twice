import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { installCrashLogging } from './lib/crashLog'
import './index.css'

installCrashLogging()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
