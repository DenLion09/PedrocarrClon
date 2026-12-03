import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

type PlaceholderPageProps = {
  eyebrow: string
  title: string
  description: string
}

export function PlaceholderPage({ eyebrow, title, description }: PlaceholderPageProps) {
  return (
    <section className="placeholder-page">
      <div className="placeholder-card">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="placeholder-description">{description}</p>
        <Link className="button button-primary" to="/#inicio">
          <ArrowLeft size={17} aria-hidden="true" /> Volver al inicio
          <ArrowRight className="placeholder-arrow" size={17} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
