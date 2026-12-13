import { useState, type FormEvent } from 'react'
import Globe from './Globe'
import PointingGuide from './PointingGuide'
import { directionThroughEarth, formatDistance, type GeoPoint } from './geodesy'
import { cities } from './locations'

function formatCoordinate(value: number, axis: 'lat' | 'lon') {
  const hemisphere = axis === 'lat'
    ? value >= 0 ? 'N' : 'S'
    : value >= 0 ? 'E' : 'W'
  return `${Math.abs(value).toFixed(4)}° ${hemisphere}`
}

function LocationFields({
  title,
  value,
  excluded,
  onChange,
}: {
  title: string
  value: string
  excluded: string
  onChange: (value: string) => void
}) {
  return (
    <div className="location-fields">
      <label>
        {title}
        <select
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">Choose a location</option>
          {cities.filter((city) => city.id !== excluded).map((city) => (
            <option key={city.id} value={city.id}>{city.name}</option>
          ))}
        </select>
      </label>
    </div>
  )
}

export default function App() {
  const [originSelection, setOriginSelection] = useState('')
  const [destinationSelection, setDestinationSelection] = useState('')
  const [origin, setOrigin] = useState<GeoPoint | null>(null)
  const [destination, setDestination] = useState<GeoPoint | null>(null)
  const [error, setError] = useState('')
  const [showInfo, setShowInfo] = useState(false)

  const applyLocations = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const first = cities.find((city) => city.id === originSelection)
    const second = cities.find((city) => city.id === destinationSelection)
    if (!first || !second || first.id === second.id) {
      setError('Choose two different locations.')
      return
    }
    setError('')
    setOrigin(first)
    setDestination(second)
  }

  const direction = origin && destination ? directionThroughEarth(origin, destination) : null

  return (
    <main>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" />
          <span>Through the Earth</span>
        </div>
        <button className="icon-button" onClick={() => setShowInfo(true)} aria-label="Open information">i</button>
      </header>

      <section className="globe-stage">
        <Globe origin={origin} destination={destination} />
        <div className="globe-hint">
          <span className="pulse-dot" />
          Drag to rotate · Scroll or pinch to zoom
        </div>
      </section>

      <section className="data-panel">
        <form className="places-form" onSubmit={applyLocations}>
          <div className="form-heading">
            <span className="eyebrow">A line across the planet</span>
            <h1>Choose two locations</h1>
          </div>
          <div className="city-fields">
            <LocationFields title="Starting location" value={originSelection} excluded={destinationSelection} onChange={(value) => {
              setOriginSelection(value)
              setOrigin(null)
              setError('')
            }} />
            <LocationFields title="Other location" value={destinationSelection} excluded={originSelection} onChange={(value) => {
              setDestinationSelection(value)
              setDestination(null)
              setError('')
            }} />
          </div>
          <button className="search-button" type="submit">Show locations</button>
        </form>

        {error && <p className="lookup-message" role="alert">{error}</p>}

        <div className="metrics">
          <div>
            <span>Starting coordinates</span>
            <strong>{origin ? `${formatCoordinate(origin.lat, 'lat')} · ${formatCoordinate(origin.lon, 'lon')}` : '—'}</strong>
          </div>
          <div>
            <span>Other coordinates</span>
            <strong>{destination ? `${formatCoordinate(destination.lat, 'lat')} · ${formatCoordinate(destination.lon, 'lon')}` : '—'}</strong>
          </div>
          <div>
            <span>Straight-line distance through Earth</span>
            <strong>{direction === null ? '—' : formatDistance(direction.distance)}</strong>
          </div>
        </div>

        <PointingGuide direction={direction} />
      </section>

      {showInfo && (
        <div className="modal-backdrop" onClick={() => setShowInfo(false)}>
          <section className="modal" onClick={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowInfo(false)} aria-label="Close">×</button>
            <span className="eyebrow">How it works</span>
            <h2>Choose two places</h2>
            <p>Choose two built-in cities, then select Show locations. Their approximate coordinates appear below the globe.</p>
            <p>Drag the globe to rotate it. Scroll or pinch to zoom. The locally hosted globe image does not gain detail as you zoom.</p>
            <p>Phone guidance estimates the straight line through Earth from the selected starting location. It requires motion permission and manual true-north calibration in portrait orientation. The sensor compass is approximate and may show magnetic north instead of true north.</p>
            <p>The transparent aiming globe is a spherical illustration, not a map. Its two markers overlap when the phone points along the through-Earth line.</p>
            <p>The app does not use GPS, geocoding, or external map tiles. Coordinates, calculations and orientation readings stay in your browser and are not saved as a history.</p>
            <p>The hosting provider receives your IP address when you load the app.</p>
            <p>If a third-party mapping or geocoding service is added in future, it may receive your IP address and the areas or place names requested. HTTPS protects requests in transit but does not hide them from the receiving service.</p>
          </section>
        </div>
      )}
    </main>
  )
}
