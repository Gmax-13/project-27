import { createRoot } from 'react-dom/client'
import '@fontsource-variable/fraunces/standard.css'
import '@fontsource-variable/fraunces/standard-italic.css'
import '@fontsource-variable/manrope/index.css'
import '@fontsource-variable/doto/index.css'
import './styles/tokens.css'
import './styles/app.css'
import './styles/pages.css'
import './styles/medal.css'
import { boot } from './state/store'
import { App } from './App'

boot().then(() => createRoot(document.getElementById('root')!).render(<App />))
