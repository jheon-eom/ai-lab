import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/global.css'
import './styles/refinement.css'
import './styles/practice.css'
import './styles/harness.css'
import './styles/editorial.css'
import './styles/learning-path.css'
import './styles/crt.css'
import './styles/reading.css'
import './journey/theme.css'
import { Root } from './Root'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
