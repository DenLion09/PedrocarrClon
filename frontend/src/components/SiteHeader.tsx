import { useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  BusFront,
  ChevronDown,
  Globe2,
  Menu,
  X,
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

const sectionLinks = [
  { label: 'Inicio', to: '/#inicio' },
  { label: 'Beneficios', to: '/#beneficios' },
  { label: 'Momentos', to: '/#momentos' },
  { label: 'Contacto', to: '/#contacto' },
]

export function SiteHeader() {
  const { pathname, hash } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [languageOpen, setLanguageOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(() => window.scrollY > 24)
  const headerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    setMenuOpen(false)
    setLanguageOpen(false)
  }, [pathname, hash])

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 24)
    window.addEventListener('scroll', updateScrollState, { passive: true })
    return () => window.removeEventListener('scroll', updateScrollState)
  }, [])

  useEffect(() => {
    if (!menuOpen && !languageOpen) return

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) {
        setMenuOpen(false)
        setLanguageOpen(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        setLanguageOpen(false)
      }
    }

    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [menuOpen, languageOpen])

  return (
    <header
      ref={headerRef}
      className={`site-header${pathname === '/' ? ' site-header-home' : ''}${isScrolled ? ' is-scrolled' : ''}`}
    >
      <div className="header-inner">
        <Link className="brand" to="/#inicio" aria-label="PEDROCARR, ir al inicio">
          <span className="brand-mark" aria-hidden="true">
            <BusFront size={22} strokeWidth={2.2} />
          </span>
          <span className="brand-wordmark">PEDRO<span>CARR</span></span>
        </Link>

        <nav
          id="primary-navigation"
          className={`primary-navigation${menuOpen ? ' is-open' : ''}`}
          aria-label="Navegación principal"
        >
          {sectionLinks.map((item) => (
            <Link key={item.label} to={item.to} onClick={() => setMenuOpen(false)}>
              {item.label}
            </Link>
          ))}
          <Link to="/destinos" onClick={() => setMenuOpen(false)}>
            Destinos
          </Link>
        </nav>

        <div className="header-actions">
          <button
            className="login-button"
            type="button"
            disabled
            title="El acceso de pasajeros estará disponible próximamente"
          >
            Iniciar sesión <ArrowUpRight size={16} aria-hidden="true" />
          </button>
          <div className="language-picker">
            <button
              className="language-button"
              type="button"
              aria-label="Idioma: Español"
              aria-haspopup="true"
              aria-expanded={languageOpen}
              onClick={() => setLanguageOpen((open) => !open)}
            >
              <Globe2 size={17} aria-hidden="true" />
              <span>ES</span>
              <ChevronDown size={14} aria-hidden="true" />
            </button>
            {languageOpen && (
              <div className="language-menu" role="menu" aria-label="Idioma disponible">
                <button type="button" role="menuitem" aria-current="true" disabled>
                  Español <span>Actual</span>
                </button>
              </div>
            )}
          </div>
          <button
            className="menu-toggle"
            type="button"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-controls="primary-navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  )
}
