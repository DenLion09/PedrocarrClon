import { useState, type Dispatch, type FormEvent, type SetStateAction } from 'react'
import {
  ArrowLeftRight,
  CalendarDays,
  ChevronDown,
  CircleDot,
  MapPin,
  Minus,
  Plus,
  Search,
  UsersRound,
} from 'lucide-react'

const destinations = [
  'Aero Habana Terminal 3',
  'La Habana',
  'Pinar del Río',
  'Varadero',
  'Aero Varadero',
  'Matanzas',
  'Cienfuegos',
  'Santa Clara',
  'Sancti Spíritus',
  'Trinidad',
  'Ciego de Ávila',
  'Camagüey',
  'Las Tunas',
  'Puerto Padre',
  'Holguín',
  'Bayamo',
  'Manzanillo',
  'Santiago de Cuba',
  'Guantánamo',
  'Baracoa',
]

function getLocalDateString() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export interface TripSearchValues {
  origin: string
  destination: string
  travelDate: string
  passengers: number
  currency: string
}

export function createInitialTripSearchValues(): TripSearchValues {
  return {
    origin: '',
    destination: '',
    travelDate: getLocalDateString(),
    passengers: 1,
    currency: 'CUP',
  }
}

interface TripSearchBarProps {
  values: TripSearchValues
  onChange: Dispatch<SetStateAction<TripSearchValues>>
  compact?: boolean
}

export function TripSearchBar({
  values,
  onChange,
  compact = false,
}: TripSearchBarProps) {
  const [passengerMenuOpen, setPassengerMenuOpen] = useState(false)
  const [status, setStatus] = useState('')
  const { origin, destination, travelDate, passengers, currency } = values
  const canSearch = Boolean(origin && destination && origin !== destination && travelDate)

  function swapRoute() {
    onChange((current) => ({
      ...current,
      origin: current.destination,
      destination: current.origin,
    }))
    setStatus('')
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStatus('La búsqueda de rutas estará disponible próximamente.')
  }

  return (
    <div className={`trip-search-dock${compact ? ' trip-search-dock-compact' : ''}`}>
      <form
        className="trip-search-panel"
        aria-label={compact ? 'Búsqueda rápida de viajes' : 'Búsqueda de viajes'}
        onSubmit={submitSearch}
      >
        <div className="trip-search-fields">
          {!compact && (
            <label className="trip-search-field">
              <span className="trip-field-label">TIPO DE VIAJE</span>
              <span className="trip-field-value">
                <CircleDot size={14} aria-hidden="true" />
                <select aria-label="Tipo de viaje" defaultValue="simple">
                  <option value="simple">VIAJE SIMPLE</option>
                </select>
                <ChevronDown className="trip-field-chevron" size={16} aria-hidden="true" />
              </span>
            </label>
          )}

          <div className="trip-route-fields">
            <label className="trip-search-field">
              <span className="trip-field-label">¿DE DÓNDE?</span>
              <span className="trip-field-value">
                <MapPin size={14} aria-hidden="true" />
                <select
                  aria-label="Origen del viaje"
                  value={origin}
                  required
                  onChange={(event) => {
                    const value = event.target.value
                    onChange((current) => ({
                      ...current,
                      origin: value,
                      destination: value === current.destination ? '' : current.destination,
                    }))
                    setStatus('')
                  }}
                >
                  <option value="" disabled>¿De dónde?</option>
                  {destinations.map((place) => (
                    <option key={place} value={place} disabled={place === destination}>
                      {place}
                    </option>
                  ))}
                </select>
                <ChevronDown className="trip-field-chevron" size={16} aria-hidden="true" />
              </span>
            </label>

            <button
              className="trip-route-swap"
              type="button"
              aria-label="Intercambiar origen y destino"
              disabled={!origin && !destination}
              onClick={swapRoute}
            >
              <ArrowLeftRight size={17} aria-hidden="true" />
            </button>

            <label className="trip-search-field">
              <span className="trip-field-label">¿A DÓNDE?</span>
              <span className="trip-field-value">
                <MapPin size={14} aria-hidden="true" />
                <select
                  aria-label="Destino del viaje"
                  value={destination}
                  required
                  onChange={(event) => {
                    const value = event.target.value
                    onChange((current) => ({
                      ...current,
                      destination: value,
                      origin: value === current.origin ? '' : current.origin,
                    }))
                    setStatus('')
                  }}
                >
                  <option value="" disabled>¿A dónde?</option>
                  {destinations.map((place) => (
                    <option key={place} value={place} disabled={place === origin}>
                      {place}
                    </option>
                  ))}
                </select>
                <ChevronDown className="trip-field-chevron" size={16} aria-hidden="true" />
              </span>
            </label>
          </div>

          <label className="trip-search-field">
            <span className="trip-field-label">FECHA</span>
            <span className="trip-field-value">
              <CalendarDays size={14} aria-hidden="true" />
              <input
                aria-label="Fecha del viaje"
                type="date"
                min={getLocalDateString()}
                value={travelDate}
                required
                onChange={(event) => {
                  onChange((current) => ({ ...current, travelDate: event.target.value }))
                  setStatus('')
                }}
              />
              <ChevronDown className="trip-field-chevron" size={16} aria-hidden="true" />
            </span>
          </label>

          <div className="trip-search-field trip-passenger-field">
            <span className="trip-field-label">PASAJEROS</span>
            <button
              className="trip-field-value trip-passenger-trigger"
              type="button"
              aria-haspopup="dialog"
              aria-expanded={passengerMenuOpen}
              onClick={() => setPassengerMenuOpen((open) => !open)}
            >
              <UsersRound size={14} aria-hidden="true" />
              <span>{passengers} {passengers === 1 ? 'Adulto' : 'Adultos'}</span>
              <ChevronDown className="trip-field-chevron" size={16} aria-hidden="true" />
            </button>
            {passengerMenuOpen && (
              <div className="passenger-popover" role="dialog" aria-label="Cantidad de pasajeros">
                <span>Adultos</span>
                <div className="passenger-stepper">
                  <button
                    type="button"
                    aria-label="Quitar un pasajero"
                    disabled={passengers <= 1}
                    onClick={() => onChange((current) => ({
                      ...current,
                      passengers: Math.max(1, current.passengers - 1),
                    }))}
                  >
                    <Minus size={15} aria-hidden="true" />
                  </button>
                  <output aria-live="polite">{passengers}</output>
                  <button
                    type="button"
                    aria-label="Agregar un pasajero"
                    onClick={() => onChange((current) => ({
                      ...current,
                      passengers: current.passengers + 1,
                    }))}
                  >
                    <Plus size={15} aria-hidden="true" />
                  </button>
                </div>
                <button
                  className="passenger-done"
                  type="button"
                  onClick={() => setPassengerMenuOpen(false)}
                >
                  Listo
                </button>
              </div>
            )}
          </div>

          <label className="trip-search-field trip-currency-field">
            <span className="trip-field-label">MONEDA</span>
            <span className="trip-field-value">
              <select
                aria-label="Moneda"
                value={currency}
                onChange={(event) => {
                  onChange((current) => ({ ...current, currency: event.target.value }))
                }}
              >
                <option value="CUP">CUP</option>
                <option value="EUR">EUR</option>
              </select>
              <ChevronDown className="trip-field-chevron" size={16} aria-hidden="true" />
            </span>
          </label>
        </div>

        <button className="trip-search-submit" type="submit" disabled={!canSearch}>
          <Search size={16} aria-hidden="true" />
          BUSCAR
        </button>
        <p className="trip-search-status" role="status" aria-live="polite">{status}</p>
      </form>
    </div>
  )
}
