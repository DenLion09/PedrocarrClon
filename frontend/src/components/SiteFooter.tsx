import { ArrowUpRight, AtSign, BusFront, Link2, MapPin, MessageCircle, Phone } from 'lucide-react'
import type { MouseEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CONTACT_CHANNELS, CONTACT_DEMO_NOTICE } from '../data/contact'

export function SiteFooter() {
  const { pathname } = useLocation()

  function scrollToContactForm(event: MouseEvent<HTMLAnchorElement>) {
    if (pathname !== '/contacto') return

    event.preventDefault()
    document.getElementById('contact-form-title')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <footer className="site-footer" id="contacto">
      <div className="footer-main">
        <div className="footer-brand">
          <Link className="brand brand-light" to="/#inicio" aria-label="PEDROCARR, ir al inicio">
            <span className="brand-mark" aria-hidden="true">
              <BusFront size={22} strokeWidth={2.2} />
            </span>
            <span className="brand-wordmark">PEDRO<span>CARR</span></span>
          </Link>
          <p>Conectamos Cuba de extremo a extremo.</p>
        </div>

        <div className="footer-column">
          <h2>Explora</h2>
          <Link to="/destinos">Destinos</Link>
          <Link to="/#beneficios">Nuestro servicio</Link>
          <Link to="/#momentos">Momentos PEDROCARR</Link>
          <Link to="/contacto#contact-title">Contacto y soporte</Link>
        </div>

        <div className="footer-column">
          <h2>Información</h2>
          <Link to="/faq">Preguntas frecuentes</Link>
          <Link to="/terminos">Términos y condiciones</Link>
          <Link to="/privacidad">Política de privacidad</Link>
        </div>

        <div className="footer-column footer-contact">
          <h2>Contacto</h2>
          <p className="contact-disclaimer">{CONTACT_DEMO_NOTICE}</p>
          <address className="contact-list">
            <span><MapPin size={15} aria-hidden="true" /> {CONTACT_CHANNELS.address}</span>
            <a href={CONTACT_CHANNELS.phoneHref}><Phone size={15} aria-hidden="true" /> {CONTACT_CHANNELS.phone} · muestra</a>
            <a href={CONTACT_CHANNELS.emailHref}><AtSign size={15} aria-hidden="true" /> {CONTACT_CHANNELS.email}</a>
            <a href={CONTACT_CHANNELS.whatsappHref} target="_blank" rel="noreferrer">
              <MessageCircle size={15} aria-hidden="true" /> WhatsApp · enlace de muestra
            </a>
            <a href={CONTACT_CHANNELS.facebookHref} target="_blank" rel="noreferrer">
              <Link2 size={15} aria-hidden="true" /> Facebook · enlace de muestra
            </a>
          </address>
          <Link
            className="official-link"
            to="/contacto#contact-form-title"
            onClick={scrollToContactForm}
          >
            Formulario de contacto <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} PEDROCARR SRL</span>
        <span className="footer-note">Imágenes ilustrativas de uso temporal.</span>
      </div>
    </footer>
  )
}
