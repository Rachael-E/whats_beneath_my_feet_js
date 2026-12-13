import { useRef, useState } from 'react'
import Globe from './Globe'
import PointingGuide from './PointingGuide'
import DirectionSummary from './DirectionSummary'
import { directionThroughEarth, formatDistance } from './geodesy'
import { cities } from './locations'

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
  const [isAiming, setIsAiming] = useState(false)
  const infoRef = useRef<HTMLDialogElement>(null)

  const origin = cities.find((city) => city.id === originSelection) ?? null
  const destination = cities.find((city) => city.id === destinationSelection) ?? null
  const direction = origin && destination ? directionThroughEarth(origin, destination) : null

  return (
    <main className={isAiming ? 'aiming-mode' : undefined}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" />
          <span>Through the Earth</span>
        </div>
        <button className="icon-button" onClick={() => infoRef.current?.showModal()} aria-label="Open information">i</button>
      </header>

      <section className={`globe-stage${isAiming ? ' is-aiming' : ''}`}>
        <div className="map-view" aria-hidden={isAiming}>
          <Globe origin={origin} destination={destination} />
          <div className="globe-hint">
            <span className="pulse-dot" />
            Drag to rotate · Scroll or pinch to zoom
          </div>
        </div>
        {direction && <PointingGuide direction={direction} isAiming={isAiming} onViewChange={setIsAiming} />}
      </section>

      <section className="data-panel">
        <section className="places-form">
          <div className="form-heading">
            <span className="eyebrow">A line across the planet</span>
            <h1>Choose two locations</h1>
          </div>
          <div className="city-fields">
            <LocationFields title="Starting location" value={originSelection} excluded={destinationSelection} onChange={(value) => {
              setOriginSelection(value)
              if (!value) setIsAiming(false)
            }} />
            <LocationFields title="Other location" value={destinationSelection} excluded={originSelection} onChange={(value) => {
              setDestinationSelection(value)
              if (!value) setIsAiming(false)
            }} />
          </div>
        </section>

        <div className="metrics">
          <div>
            <span>Straight-line distance through Earth</span>
            <strong>{direction === null ? '—' : formatDistance(direction.distance)}</strong>
          </div>
        </div>

        <DirectionSummary direction={direction} startingLocation={origin?.name} />
        <p className="reading-notice">Readings are approximate!</p>
      </section>

      <dialog ref={infoRef} className="modal" aria-labelledby="info-title" onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.currentTarget.close()
        }
      }} onClick={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect()
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
          event.currentTarget.close()
        }
      }}>
        <button className="modal-close" onClick={() => infoRef.current?.close()} aria-label="Close">×</button>
        <span className="eyebrow">How it works</span>
        <h2 id="info-title">How to use the app</h2>
        <ol>
          <li>Choose two cities. The globe updates automatically. Drag to rotate it; scroll or pinch to zoom.</li>
          <li>On a phone in portrait, select <strong>Point toward destination</strong> on the globe and allow orientation access if asked.</li>
          <li>Hold the phone flat, screen up, with its top edge pointing to true north using a trusted reference, then select <strong>Set north</strong>. The sensor compass may show magnetic north.</li>
          <li>Point the phone&apos;s top edge toward the destination and tilt it downward until the globe markers overlap. Use <strong>Back to map</strong> to stop guidance.</li>
        </ol>
      </dialog>
    </main>
  )
}
