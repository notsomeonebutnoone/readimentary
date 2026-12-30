import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import LegalPage from './components/LegalPage.jsx'

const LEGAL_PATHS = { '/terms': 'terms', '/privacy': 'privacy' }
const legalPage = LEGAL_PATHS[window.location.pathname.replace(/\/+$/, '').toLowerCase()]

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {legalPage ? <LegalPage page={legalPage} /> : <App />}
  </StrictMode>,
)
