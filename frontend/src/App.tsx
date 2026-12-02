import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { SiteFooter } from './components/SiteFooter'
import { SiteHeader } from './components/SiteHeader'
import { HomePage } from './pages/HomePage'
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
          <Route
            path="/destinos"
            element={
              <PlaceholderPage
                eyebrow="PRÓXIMAMENTE"
                title="Destinos"
                description="Estamos preparando el catálogo de destinos y rutas de PEDROCARR."
              />
            }
          />
          <Route
            path="/faq"
            element={
              <PlaceholderPage
                eyebrow="AYUDA"
                title="Preguntas frecuentes"
                description="Pronto encontrarás aquí respuestas sobre reservas, equipaje y viajes."
              />
            }
          />
          <Route
            path="/terminos"
            element={
              <PlaceholderPage
                eyebrow="INFORMACIÓN"
                title="Términos y condiciones"
                description="Las condiciones del servicio estarán disponibles en esta sección."
              />
            }
          />
          <Route
            path="/privacidad"
            element={
              <PlaceholderPage
                eyebrow="INFORMACIÓN"
                title="Política de privacidad"
                description="La información sobre privacidad estará disponible en esta sección."
              />
            }
          />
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
