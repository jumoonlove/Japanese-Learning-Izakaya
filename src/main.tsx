import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { CheckScreen } from './check/CheckScreen.tsx'
import { UpdateBanner } from './UpdateBanner.tsx'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('#root가 없음')
createRoot(root).render(
  <StrictMode>
    <CheckScreen />
    <UpdateBanner />
  </StrictMode>,
)
