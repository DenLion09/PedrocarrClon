import { useState, type FormEvent } from 'react'
import { AtSign, Link2, MapPin, MessageCircle, Phone } from 'lucide-react'
import { CONTACT_CHANNELS, CONTACT_DEMO_NOTICE } from '../data/contact'

export function ContactPage() {
  const [formValid, setFormValid] = useState(false)
  const [status, setStatus] = useState('')

  function updateFormState(event: FormEvent<HTMLFormElement>) {
    setFormValid(event.currentTarget.checkValidity())
    setStatus('')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStatus('El formulario aún no está conectado. Tu mensaje no se ha enviado.')
  }

  return (
    <section className="contact-page" aria-labelledby="contact-title">
      <header className="contact-intro page-container">
        <p className="eyebrow">ESTAMOS PARA AYUDARTE</p>
        <h1 id="contact-title">Contacto y soporte</h1>
        <p>Consulta la información de contacto o prepara una solicitud para nuestro equipo.</p>
      </header>

      <div className="contact-layout page-container">
        <section className="contact-card" aria-labelledby="contact-details-title">
          <h2 id="contact-details-title">Información de contacto</h2>
          <p className="contact-demo-notice">{CONTACT_DEMO_NOTICE}</p>
          <address className="contact-page-list">
            <span><MapPin size={18} aria-hidden="true" />{CONTACT_CHANNELS.address}</span>
            <a href={CONTACT_CHANNELS.phoneHref}>
              <Phone size={18} aria-hidden="true" />{CONTACT_CHANNELS.phone} · muestra
            </a>
            <a href={CONTACT_CHANNELS.emailHref}>
              <AtSign size={18} aria-hidden="true" />{CONTACT_CHANNELS.email}
            </a>
            <a href={CONTACT_CHANNELS.whatsappHref} target="_blank" rel="noreferrer">
              <MessageCircle size={18} aria-hidden="true" />WhatsApp · enlace de muestra
            </a>
            <a href={CONTACT_CHANNELS.facebookHref} target="_blank" rel="noreferrer">
              <Link2 size={18} aria-hidden="true" />Facebook · enlace de muestra
            </a>
          </address>
          <p className="contact-demo-notice">
            El envío no está disponible hasta conectar un servicio de recepción de mensajes.
          </p>
        </section>

        <form
          className="contact-form"
          aria-label="Formulario de contacto"
          onInput={updateFormState}
          onSubmit={handleSubmit}
        >
          <h2 id="contact-form-title">Envíanos una consulta</h2>
          <label>
            Nombre
            <input name="name" autoComplete="name" required />
          </label>
          <label>
            Correo electrónico
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Teléfono
            <input name="phone" type="tel" autoComplete="tel" required />
          </label>
          <label>
            Mensaje
            <textarea name="message" rows={5} required />
          </label>
          <button className="button button-primary contact-submit" type="submit" disabled={!formValid}>
            Enviar consulta
          </button>
          <p className="contact-form-status" role="status" aria-live="polite">{status}</p>
        </form>
      </div>
    </section>
  )
}
