import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { SiteFooter } from './components/SiteFooter'
import { SiteHeader } from './components/SiteHeader'
import { ContactPage } from './pages/ContactPage'
import { DestinationsPage } from './pages/DestinationsPage'
import { HomePage } from './pages/HomePage'
import { FaqPage, PrivacyPage, TermsPage } from './pages/InformationPages'
import { PlaceholderPage } from './pages/PlaceholderPage'
import './App.css'

function ScrollToHash() {
  const { hash, pathname } = useLocation()

  useEffect(() => {
    if (!hash) return

    requestAnimationFrame(() => {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({
        behavior: 'smooth',
      })
    })
  }, [hash, pathname])

  return null
}

function App() {
  return (
    <>
      <ScrollToHash />
      <SiteHeader />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/destinos" element={<DestinationsPage />} />
          <Route path="/contacto" element={<ContactPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/terminos" element={<TermsPage />} />
          <Route path="/privacidad" element={<PrivacyPage />} />
          <Route
            path="*"
            element={
              <PlaceholderPage
                eyebrow="404"
                title="No encontramos esta página"
                description="Vuelve al inicio para seguir explorando."
              />
            }
          />
        </Routes>
      </main>
      <SiteFooter />
    </>
  )
}

export default App
