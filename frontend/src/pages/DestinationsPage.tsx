import { useState } from 'react'
import { ArrowLeft, ArrowRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DESTINATIONS } from '../data/destinations'

const DESTINATIONS_PER_PAGE = 6
const pageCount = Math.ceil(DESTINATIONS.length / DESTINATIONS_PER_PAGE)
const orderedDestinations = [...DESTINATIONS].sort((first, second) =>
  first.name.localeCompare(second.name, 'es'),
)

export function DestinationsPage() {
  const [currentPage, setCurrentPage] = useState(1)
  const pageStart = (currentPage - 1) * DESTINATIONS_PER_PAGE
  const pageDestinations = orderedDestinations.slice(pageStart, pageStart + DESTINATIONS_PER_PAGE)
  const firstDestination = pageStart + 1
  const lastDestination = pageStart + pageDestinations.length

  return (
    <section className="destinations-page" aria-labelledby="destinations-title">
      <header className="destinations-intro">
        <div className="page-container">
          <h1 id="destinations-title">Destinos PEDROCARR</h1>
          <p>
            Explora los destinos publicados y elige una parada para preparar tu búsqueda de viaje.
          </p>
        </div>
      </header>

      <div className="page-container destination-catalog">
        <div className="destination-list-heading">
          <h2>Encuentra tu próxima parada</h2>
          <p aria-live="polite">
            Mostrando {firstDestination}–{lastDestination} de {DESTINATIONS.length} destinos
          </p>
        </div>

        <ul className="destination-list" aria-live="polite" aria-atomic="true">
          {pageDestinations.map((destination) => (
            <li className="destination-row" key={destination.name}>
              <span className="destination-pin" aria-hidden="true">
                <MapPin size={19} strokeWidth={1.8} />
              </span>
              <div className="destination-details">
                <h3>{destination.name}</h3>
                <p>{destination.province}</p>
              </div>
              <Link
                className="destination-select"
                to="/#inicio"
                state={{ tripDestination: destination.name }}
                aria-label={`Buscar viaje con destino a ${destination.name}, ${destination.province}`}
              >
                Elegir destino <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>

        <nav className="destination-pagination" aria-label="Paginación de destinos">
          <button
            className="destination-page-control"
            type="button"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Anterior
          </button>
          <div className="destination-page-numbers">
            {Array.from({ length: pageCount }, (_, index) => {
              const page = index + 1
              return (
                <button
                  className="destination-page-number"
                  type="button"
                  key={page}
                  aria-label={`Página ${page}`}
                  aria-current={currentPage === page ? 'page' : undefined}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              )
            })}
          </div>
          <button
            className="destination-page-control"
            type="button"
            disabled={currentPage === pageCount}
            onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))}
          >
            Siguiente
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </nav>
      </div>
    </section>
  )
}
