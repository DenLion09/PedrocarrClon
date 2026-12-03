import { Link } from 'react-router-dom'

type InformationPageProps = {
  eyebrow: string
  title: string
  description: string
  notice: string
  sections: { title: string; description: string }[]
}

function InformationPage({
  eyebrow,
  title,
  description,
  notice,
  sections,
}: InformationPageProps) {
  return (
    <section className="information-page" aria-labelledby="information-title">
      <header className="information-intro page-container">
        <p className="eyebrow">{eyebrow}</p>
        <h1 id="information-title">{title}</h1>
        <p>{description}</p>
      </header>
      <div className="information-content page-container">
        <p className="information-notice">{notice}</p>
        <div className="information-sections">
          {sections.map((section) => (
            <section className="information-card" key={section.title}>
              <h2>{section.title}</h2>
              <p>{section.description}</p>
            </section>
          ))}
        </div>
        <Link className="button button-primary" to="/contacto">
          Ir a contacto
        </Link>
      </div>
    </section>
  )
}

export function FaqPage() {
  return (
    <InformationPage
      eyebrow="AYUDA"
      title="Preguntas frecuentes"
      description="Información general sobre viajes, reservas y atención a pasajeros."
      notice="La búsqueda y el envío de solicitudes de este prototipo aún no están conectados a servicios operativos."
      sections={[
        {
          title: '¿Cuándo se confirma una reserva?',
          description: 'Según la especificación del servicio, la reserva se confirma después de registrar el pago y emitir el boleto.',
        },
        {
          title: '¿Con cuánta anticipación debo llegar?',
          description: 'La especificación indica que el check-in comienza una hora antes de la salida y termina diez minutos antes.',
        },
        {
          title: '¿Pueden viajar solos los menores de edad?',
          description: 'La regla indicada en la especificación requiere que los menores de 16 años viajen acompañados por una persona adulta.',
        },
        {
          title: '¿Cómo se gestionan cambios y cancelaciones?',
          description: 'Se rigen por las condiciones vigentes de la reserva. Las penalidades dependen de la anticipación y deben confirmarse en los términos oficiales.',
        },
      ]}
    />
  )
}

export function TermsPage() {
  return (
    <InformationPage
      eyebrow="INFORMACIÓN"
      title="Términos y condiciones"
      description="Reglas generales previstas para el servicio de transporte interprovincial."
      notice="Borrador informativo basado en el SRS. No sustituye los términos oficiales y requiere validación de PEDROCARR antes de publicarse como política vigente."
      sections={[
        {
          title: 'Reserva y boleto',
          description: 'Una reserva se considera confirmada solo después de registrar el pago y emitir el boleto. El boleto es nominativo, personal e intransferible.',
        },
        {
          title: 'Presentación para el viaje',
          description: 'El pasajero debe presentarse al check-in desde una hora antes de la salida. El check-in finaliza diez minutos antes de la partida; los menores de 16 años deben viajar acompañados por una persona adulta.',
        },
        {
          title: 'Cambios y cancelaciones',
          description: 'Las modificaciones, cancelaciones y posibles reembolsos están sujetos a las condiciones aplicables a la reserva. Confirma la política vigente antes de realizar una compra.',
        },
        {
          title: 'Cambios operativos',
          description: 'La especificación contempla reprogramación o reintegro cuando PEDROCARR cancela una salida o transfiere pasajeros por necesidades operativas o fuerza mayor.',
        },
      ]}
    />
  )
}

export function PrivacyPage() {
  return (
    <InformationPage
      eyebrow="INFORMACIÓN"
      title="Política de privacidad"
      description="Información provisional sobre privacidad y datos personales."
      notice="Esta página no constituye una política de privacidad vigente. La entidad responsable debe validar y completar el contenido antes de recopilar datos de usuarios."
      sections={[
        {
          title: 'Datos que podrían solicitarse',
          description: 'La especificación contempla datos de contacto y, para emitir boletos, nombres, apellidos, fecha de nacimiento e identificación de cada pasajero.',
        },
        {
          title: 'Seguridad y pagos',
          description: 'La especificación requiere transmisión segura de datos personales y pagos, protección de contraseñas y trazabilidad de las operaciones. Este prototipo no procesa reservas ni pagos.',
        },
        {
          title: 'Información pendiente de validación',
          description: 'Antes de publicar una política deben confirmarse la entidad responsable, finalidades y base del tratamiento, plazos de conservación, derechos de las personas y canales oficiales de contacto.',
        },
        {
          title: 'Cookies',
          description: 'La especificación requiere informar sobre las cookies y obtener el consentimiento correspondiente antes de utilizar cookies no esenciales.',
        },
      ]}
    />
  )
}
