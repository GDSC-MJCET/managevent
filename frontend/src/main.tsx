import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import RecapApp from './features/recap/RecapApp.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RecapApp />
  </StrictMode>,
)
