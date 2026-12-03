import { ArrowUpRight, AtSign, BusFront, Link2, MapPin, MessageCircle, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'

export function SiteFooter() {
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
        </div>

        <div className="footer-column">
          <h2>Información</h2>
          <Link to="/faq">Preguntas frecuentes</Link>
          <Link to="/terminos">Términos y condiciones</Link>
          <Link to="/privacidad">Política de privacidad</Link>
        </div>

        <div className="footer-column footer-contact">
          <h2>Contacto</h2>
          <p className="contact-disclaimer">
            Datos provisionales para diseño. Sustituir por información verificada antes de publicar.
          </p>
          <address className="contact-list">
            <span><MapPin size={15} aria-hidden="true" /> Dirección pendiente · La Habana, Cuba</span>
            <span><Phone size={15} aria-hidden="true" /> +53 000 000 000 · placeholder</span>
            <span><AtSign size={15} aria-hidden="true" /> contacto@pedrocarr.example</span>
            <span><MessageCircle size={15} aria-hidden="true" /> WhatsApp · número pendiente</span>
            <span><Link2 size={15} aria-hidden="true" /> Facebook · enlace pendiente</span>
          </address>
          <a
            className="official-link"
            href="https://www.pedrocarr.com/"
            target="_blank"
            rel="noreferrer"
          >
            Sitio oficial <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} PEDROCARR SRL</span>
        <span className="footer-note">Imágenes ilustrativas de uso temporal.</span>
      </div>
    </footer>
  )
}
