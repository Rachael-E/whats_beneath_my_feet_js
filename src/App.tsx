import { useState, type FormEvent } from 'react'
import Globe from './Globe'
import PointingGuide from './PointingGuide'
import { directionThroughEarth, formatDistance } from './geodesy'
import { searchCities, type CityResult } from './geocoding'

function formatCoordinate(value: number, axis: 'lat' | 'lon') {
  const hemisphere = axis === 'lat'
    ? value >= 0 ? 'N' : 'S'
    : value >= 0 ? 'E' : 'W'
  return `${Math.abs(value).toFixed(4)}° ${hemisphere}`
}

function CityChoices({
  title,
  results,
  selected,
  onSelect,
}: {
  title: string
  results: CityResult[]
  selected: CityResult | null
  onSelect: (result: CityResult) => void
}) {
  if (results.length === 0) return null
  return (
    <section className="city-results" aria-label={`${title} search results`}>
      <span className="eyebrow">{title} matches</span>
      <div className="result-list">
        {results.map((result) => (
          <button
            type="button"
            className={`result-option${selected?.id === result.id ? ' selected' : ''}`}
            key={result.id}
            onClick={() => onSelect(result)}
          >
            <span>{result.name}</span>
            <small>{result.type} · {formatCoordinate(result.lat, 'lat')}, {formatCoordinate(result.lon, 'lon')}</small>
          </button>
        ))}
      </div>
    </section>
  )
}

export default function App() {
  const [originQuery, setOriginQuery] = useState('')
  const [destinationQuery, setDestinationQuery] = useState('')
  const [originResults, setOriginResults] = useState<CityResult[]>([])
  const [destinationResults, setDestinationResults] = useState<CityResult[]>([])
  const [origin, setOrigin] = useState<CityResult | null>(null)
  const [destination, setDestination] = useState<CityResult | null>(null)
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [showInfo, setShowInfo] = useState(false)

  const changeOriginQuery = (value: string) => {
    setOriginQuery(value)
    setOrigin(null)
    setOriginResults([])
    setSearchError('')
  }

  const changeDestinationQuery = (value: string) => {
    setDestinationQuery(value)
    setDestination(null)
    setDestinationResults([])
    setSearchError('')
  }

  const findCities = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!originQuery.trim() || !destinationQuery.trim()) {
      setSearchError('Enter both cities before searching.')
      return
    }

    setIsSearching(true)
    setSearchError('')
    setOrigin(null)
    setDestination(null)
    setOriginResults([])
    setDestinationResults([])

    const lookup = async (query: string) => {
      try {
        return { results: await searchCities(query), error: '' }
      } catch (error) {
        return {
          results: [],
          error: error instanceof Error ? error.message : 'The place search failed.',
        }
      }
    }

    try {
      const [originLookup, destinationLookup] = await Promise.all([
        lookup(originQuery),
        lookup(destinationQuery),
      ])
      setOriginResults(originLookup.results)
      setDestinationResults(destinationLookup.results)
      setOrigin(originLookup.results[0] ?? null)
      setDestination(destinationLookup.results[0] ?? null)

      const messages = [
        originLookup.error && `Starting city: ${originLookup.error}`,
        destinationLookup.error && `Other city: ${destinationLookup.error}`,
        originLookup.results.length === 0 && !originLookup.error && 'No match found for the starting city.',
        destinationLookup.results.length === 0 && !destinationLookup.error && 'No match found for the other city.',
      ].filter(Boolean)
      setSearchError(messages.join(' '))
    } finally {
      setIsSearching(false)
    }
  }

  const direction = origin && destination
    ? directionThroughEarth(origin, destination)
    : null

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
        <form className="places-form" onSubmit={findCities}>
          <div className="form-heading">
            <div>
              <span className="eyebrow">A line across the planet</span>
              <h1>Choose two cities</h1>
            </div>
          </div>
          <div className="city-fields">
            <label>
              Starting city
              <input
                autoComplete="off"
                required
                disabled={isSearching}
                value={originQuery}
                onChange={(event) => changeOriginQuery(event.target.value)}
                placeholder="e.g. Edinburgh, UK"
              />
            </label>
            <label>
              Other city
              <input
                autoComplete="off"
                required
                disabled={isSearching}
                value={destinationQuery}
                onChange={(event) => changeDestinationQuery(event.target.value)}
                placeholder="e.g. Sydney, Australia"
              />
            </label>
          </div>
          <button className="search-button" type="submit" disabled={isSearching}>
            {isSearching ? 'Finding cities…' : 'Find both cities'}
          </button>
        </form>

        {searchError && <p className="lookup-message" role="alert">{searchError}</p>}

        <div className="results-grid">
          <CityChoices
            title="Starting city"
            results={originResults}
            selected={origin}
            onSelect={setOrigin}
          />
          <CityChoices
            title="Other city"
            results={destinationResults}
            selected={destination}
            onSelect={setDestination}
          />
        </div>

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

        <p className="provider-credit">
          City search by Nominatim · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>
        </p>
      </section>

      {showInfo && (
        <div className="modal-backdrop" onClick={() => setShowInfo(false)}>
          <section className="modal" onClick={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowInfo(false)} aria-label="Close">×</button>
            <span className="eyebrow">How it works</span>
            <h2>Choose two places</h2>
            <p>Enter a starting city and another city, then search. Pick the matching result for each; their coordinates are placed on the globe.</p>
            <p>Drag the globe to rotate it. Scroll or pinch to zoom.</p>
            <p>Phone guidance estimates the straight line through Earth from the selected starting city. It requires motion permission and manual true-north calibration in portrait orientation.</p>
            <p>Map tiles are loaded from OpenStreetMap. The provider receives your IP address and can infer the map areas you view.</p>
            <p>Searches only happen when you submit the form. City queries are cached for this session. Nominatim receives the city text you search for and your IP address. See the <a href="https://osmfoundation.org/wiki/Privacy_Policy" target="_blank" rel="noreferrer">OpenStreetMap privacy policy</a>.</p>
            <p>Geocoding data is provided by OpenStreetMap contributors under the ODbL.</p>
          </section>
        </div>
      )}
    </main>
  )
}
