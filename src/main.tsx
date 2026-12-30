import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './kit/header.css'
import '@fontsource/lexend/latin-400.css'
import '@fontsource/lexend/latin-700.css'
import '@fontsource/source-serif-4/latin-400.css'
import '@fontsource/source-serif-4/latin-600.css'
import '@fontsource/source-serif-4/latin-700.css'
import './index.css'
import './kit-shared/components/kofi.css'
import App from './App.tsx'
import { startActiveTimer, tipSpotFromPath } from './kit-shared/lib/kofi'
import { migrateKofi } from './usage'
import { registerServiceWorker } from './kit/pwa'
import { NotFound } from './components/NotFound'
import TipRedirect from './kit-shared/components/TipRedirect'

migrateKofi() // moves this app's older tip record into the shared one, once
startActiveTimer() // counts active use for the Ko-fi card (kit-shared/lib/kofi.ts)
registerServiceWorker() // offline support and the 'Update now' banner (PLAYBOOK section 9)

const tipSpot = tipSpotFromPath(location.pathname)
// The host sends every unknown address to the app, so show the standard 404 for anything but the home page.
const isHome = ['/', '/index.html'].includes(location.pathname)

createRoot(document.getElementById('root')!).render(
  <StrictMode>{tipSpot ? <TipRedirect spot={tipSpot} /> : isHome ? <App /> : <NotFound />}</StrictMode>,
)
