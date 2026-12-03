import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BusFront,
  Clock3,
  Headset,
  ShieldCheck,
  Snowflake,
  UsersRound,
  X,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  createInitialTripSearchValues,
  TripSearchBar,
} from '../components/TripSearchBar'
import { DESTINATIONS } from '../data/destinations'

const benefits = [
  {
    icon: BusFront,
    title: 'Ómnibus modernos',
    description: 'Vehículos ejecutivos con altos estándares de confort.',
  },
  {
    icon: Snowflake,
    title: 'Climatización',
    description: 'Ambiente climatizado durante todo el recorrido.',
  },
  {
    icon: UsersRound,
    title: 'Conductores profesionales',
    description: 'Personal altamente capacitado y con amplia experiencia.',
  },
  {
    icon: Clock3,
    title: 'Puntualidad',
    description: 'Operaciones organizadas para cumplir cada itinerario.',
  },
  {
    icon: ShieldCheck,
    title: 'Viaje seguro',
    description: 'Comprometidos con la seguridad de nuestros pasajeros.',
  },
  {
    icon: Headset,
    title: 'Atención personalizada',
    description: 'Nuestro equipo acompaña al cliente antes y durante el viaje.',
  },
]

const galleryImages = [
  {
    src: '/images/gallery-coast.webp',
    alt: 'Olas rompen suavemente junto a la costa.',
    caption: 'La brisa que acompaña el camino',
    className: 'gallery-card-wide',
  },
  {
    src: '/images/gallery-landscape.webp',
    alt: 'El sol aparece sobre una cadena de montañas.',
    caption: 'Un nuevo horizonte',
    className: '',
  },
  {
    src: '/images/gallery-city.webp',
    alt: 'Una avenida urbana al atardecer entre edificios.',
    caption: 'Cada ciudad, una historia',
    className: '',
  },
]

function CubaRouteMap() {
  return (
    <svg
      className="benefits-map"
      viewBox="0 0 774 265"
      aria-hidden="true"
      focusable="false"
    >
      <image
        className="benefits-map-image"
        href="/images/cuba.svg"
        width="774"
        height="265"
      />
      <path
        className="benefits-map-route"
        d="M88 64 163 32 189 15 211 30 267 50 322 80 354 56 396 102 451 101 507 144 567 174 649 194 574 229 643 237 719 235"
      />
      <g className="benefits-map-stop">
        <circle cx="88" cy="64" r="6" />
        <text x="61" y="49">Pinar del Río</text>
        <circle cx="189" cy="15" r="4.5" />
        <text x="166" y="54">La Habana</text>
        <circle cx="267" cy="50" r="6" />
        <text x="248" y="69">Matanzas</text>
        <circle cx="451" cy="101" r="6" />
        <text x="426" y="87">Ciego de Ávila</text>
        <circle cx="507" cy="144" r="6" />
        <text x="490" y="164">Camagüey</text>
        <circle cx="567" cy="174" r="6" />
        <text x="541" y="158">Las Tunas</text>
        <circle cx="643" cy="237" r="6" />
        <text x="614" y="222">Santiago de Cuba</text>
      </g>
      <g className="benefits-map-stop benefits-map-secondary-stops">
        <circle cx="163" cy="32" r="4.5"><title>Artemisa</title></circle>
        <circle cx="211" cy="30" r="4.5"><title>Mayabeque</title></circle>
        <circle cx="354" cy="56" r="4.5"><title>Villa Clara</title></circle>
        <circle cx="322" cy="80" r="4.5"><title>Cienfuegos</title></circle>
        <circle cx="396" cy="102" r="4.5"><title>Sancti Spíritus</title></circle>
        <circle cx="649" cy="194" r="4.5"><title>Holguín</title></circle>
        <circle cx="574" cy="229" r="4.5"><title>Granma</title></circle>
        <circle cx="719" cy="235" r="4.5"><title>Guantánamo</title></circle>
      </g>
    </svg>
  )
}

export function HomePage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [activeImage, setActiveImage] = useState<number | null>(null)
  const [tripSearchValues, setTripSearchValues] = useState(createInitialTripSearchValues)
  const [showStickySearch, setShowStickySearch] = useState(false)
  const heroRef = useRef<HTMLElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const state = location.state as { tripDestination?: unknown } | null
    if (typeof state?.tripDestination !== 'string') return

    const selectedDestination = DESTINATIONS.find(
      (destination) => destination.name === state.tripDestination,
    )
    if (!selectedDestination) return

    setTripSearchValues((current) => ({
      ...current,
      origin: current.origin === selectedDestination.name ? '' : current.origin,
      destination: selectedDestination.name,
    }))
    navigate(
      { pathname: location.pathname, search: location.search, hash: location.hash },
      { replace: true, state: null },
    )
  }, [location, navigate])

  useEffect(() => {
    const updateStickySearch = () => {
      const heroBottom = heroRef.current?.getBoundingClientRect().bottom
      const headerHeight = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0
      setShowStickySearch(heroBottom !== undefined && heroBottom <= headerHeight)
    }

    updateStickySearch()
    window.addEventListener('scroll', updateStickySearch, { passive: true })
    window.addEventListener('resize', updateStickySearch)
    return () => {
      window.removeEventListener('scroll', updateStickySearch)
      window.removeEventListener('resize', updateStickySearch)
    }
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (activeImage !== null && !dialog.open) {
      dialog.showModal()
    } else if (activeImage === null && dialog.open) {
      dialog.close()
    }
  }, [activeImage])

  function showPreviousImage() {
    setActiveImage((current) =>
      current === null ? null : (current - 1 + galleryImages.length) % galleryImages.length,
    )
  }

  function showNextImage() {
    setActiveImage((current) =>
      current === null ? null : (current + 1) % galleryImages.length,
    )
  }

  function handleDialogKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'ArrowLeft') showPreviousImage()
    if (event.key === 'ArrowRight') showNextImage()
  }

  return (
    <>
      <section ref={heroRef} className="hero-section" id="inicio">
        <div className="hero-visual">
          <div className="hero-image-frame">
            <img
              className="hero-image"
              src="/images/gallery-road.webp"
              alt="Autobús de carretera detenido durante un viaje."
              fetchPriority="high"
            />
            <div className="hero-image-shade" />
          </div>
        </div>
        <TripSearchBar values={tripSearchValues} onChange={setTripSearchValues} />
      </section>

      {showStickySearch && (
        <TripSearchBar
          compact
          values={tripSearchValues}
          onChange={setTripSearchValues}
        />
      )}

      <section className="benefits-section section-pad" id="beneficios">
        <div className="page-container benefits-layout">
          <div className="section-heading benefits-heading">
            <div>
              <p className="eyebrow">VIAJA CON PEDROCARR</p>
              <h2>Conectamos Cuba<br /><span>de extremo a extremo.</span></h2>
            </div>
            <p className="section-intro">
              Viaja entre las principales ciudades del país con rutas confiables y una operación
              diseñada para ofrecer puntualidad y seguridad.
            </p>
            <CubaRouteMap />
            <div className="benefits-footer">
              <p>Más de 30 destinos conectados en toda Cuba</p>
              <Link className="button benefits-button" to="/destinos">
                Reservar en nuestras rutas <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="benefits-grid">
            {benefits.map(({ icon: Icon, title, description }, index) => (
              <article className="benefit-card" key={title}>
                <div className="benefit-icon"><Icon size={22} strokeWidth={1.8} aria-hidden="true" /></div>
                <span className="benefit-index">0{index + 1}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="gallery-section section-pad" id="momentos">
        <div className="page-container">
          <div className="gallery-heading">
            <div>
              <p className="eyebrow">MOMENTOS PEDROCARR</p>
              <h2>Cada viaje,<br /><span>una historia.</span></h2>
            </div>
            <p className="section-intro">
              Hay paisajes que se quedan contigo. Mira el camino desde otra ventana y déjate
              sorprender por lo que encuentras.
            </p>
          </div>
          <div className="gallery-grid">
            {galleryImages.map((image, index) => (
              <button
                className={`gallery-card ${image.className}`}
                key={image.src}
                type="button"
                aria-label={`Ampliar foto: ${image.caption}`}
                onClick={() => setActiveImage(index)}
              >
                <img src={image.src} alt={image.alt} loading="lazy" decoding="async" />
                <span className="gallery-card-overlay">
                  <span>{image.caption}</span>
                  <span className="gallery-expand" aria-hidden="true"><ArrowUpRight size={19} /></span>
                </span>
              </button>
            ))}
          </div>
          <p className="gallery-disclaimer">Imágenes ilustrativas de uso temporal.</p>
          <div className="gallery-cta">
            <div>
              <span className="cta-kicker">TU PRÓXIMA AVENTURA</span>
              <h3>Empieza a imaginar<br />hacia dónde ir.</h3>
            </div>
            <Link className="button button-light" to="/destinos">
              Explorar destinos <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <dialog
        ref={dialogRef}
        className="gallery-dialog"
        aria-label="Galería de momentos PEDROCARR"
        onClose={() => setActiveImage(null)}
        onKeyDown={handleDialogKeyDown}
        onClick={(event) => {
          if (event.target === event.currentTarget) setActiveImage(null)
        }}
      >
        {activeImage !== null && (
          <div className="dialog-content">
            <div className="dialog-topline">
              <span>{String(activeImage + 1).padStart(2, '0')} / {String(galleryImages.length).padStart(2, '0')}</span>
              <button
                className="dialog-close"
                type="button"
                aria-label="Cerrar galería"
                onClick={() => setActiveImage(null)}
              >
                <X size={22} aria-hidden="true" />
              </button>
            </div>
            <img
              src={galleryImages[activeImage].src}
              alt={galleryImages[activeImage].alt}
            />
            <div className="dialog-caption">
              <p id="gallery-dialog-caption">{galleryImages[activeImage].caption}</p>
              <div className="dialog-controls">
                <button type="button" aria-label="Foto anterior" onClick={showPreviousImage}>
                  <ArrowLeft size={18} aria-hidden="true" />
                </button>
                <button type="button" aria-label="Foto siguiente" onClick={showNextImage}>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  )
}
