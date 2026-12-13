import { useEffect, useRef, useState } from 'react'
import type { EarthDirection } from './geodesy'
import AimingGlobe from './AimingGlobe'
import { headingDifference, normalizeHeading, phoneDirection, sensorCompassHeading, type PhoneDirection } from './orientation'

type Reading = PhoneDirection & { alpha: number; beta: number; gamma: number | null; compass: number | null; landscape: boolean }
type SensorStatus = 'idle' | 'waiting' | 'ready' | 'error'

function isLandscape(): boolean {
  const type = window.screen.orientation?.type
  if (type) return type.startsWith('landscape')
  return Math.abs(Number(window.orientation ?? 0)) === 90
}

function compassDirection(bearing: number): string {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return names[Math.round(bearing / 45) % names.length]
}

function Compass({ heading, calibrated }: { heading: number | null; calibrated: boolean }) {
  return (
    <div className="compass-visual">
      <span className="visual-title">Compass</span>
      <svg viewBox="0 0 160 160" role="img" aria-label={heading === null ? 'Compass unavailable' : `Phone heading approximately ${Math.round(heading) % 360} degrees`}>
        <circle cx="80" cy="80" r="67" className="compass-circle" />
        {heading !== null && (
          <g transform={`rotate(${-heading} 80 80)`}>
            <path d="M80 20 L75 35 L85 35 Z" className="compass-north" />
            <text x="80" y="15" className="compass-north-label">N</text>
            <text x="145" y="84">E</text>
            <text x="80" y="150">S</text>
            <text x="15" y="84">W</text>
          </g>
        )}
        <path d="M80 39 L75 49 L85 49 Z" className="compass-pointer" />
        <text x="80" y="86" className="compass-value">{heading === null ? '—' : `${Math.round(heading) % 360}°`}</text>
      </svg>
      <span className="visual-caption">{heading === null ? 'North unavailable' : calibrated ? 'Manually calibrated north' : 'Sensor north may be magnetic'}</span>
    </div>
  )
}

export default function PointingGuide({ direction }: { direction: EarthDirection | null }) {
  const [status, setStatus] = useState<SensorStatus>('idle')
  const [message, setMessage] = useState('')
  const [reading, setReading] = useState<Reading | null>(null)
  const [northReference, setNorthReference] = useState<number | null>(null)
  const cleanupRef = useRef<(() => void) | null>(null)
  const mountedRef = useRef(false)
  const generationRef = useRef(0)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      generationRef.current += 1
      cleanupRef.current?.()
    }
  }, [])

  const start = async () => {
    const generation = ++generationRef.current
    cleanupRef.current?.()
    cleanupRef.current = null
    setReading(null)
    setNorthReference(null)
    setMessage('')

    if (!window.isSecureContext || typeof DeviceOrientationEvent === 'undefined') {
      setStatus('error')
      setMessage('Orientation sensors require HTTPS or localhost and a supported device.')
      return
    }
    setStatus('waiting')
    try {
      const api = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
        requestPermission?: () => Promise<PermissionState>
      }
      if (api.requestPermission && await api.requestPermission() !== 'granted') {
        if (mountedRef.current && generation === generationRef.current) {
          setStatus('error')
          setMessage('Orientation permission was denied. Allow motion access in your browser settings.')
        }
        return
      }
    } catch (error) {
      console.error('Unable to request orientation permission:', error)
      if (mountedRef.current && generation === generationRef.current) {
        setStatus('error')
        setMessage('Could not request orientation permission. Check your browser settings.')
      }
      return
    }
    if (!mountedRef.current || generation !== generationRef.current) return

    let activeEvent: string | null = null
    let lastUpdate = -Infinity
    let compassReading: { heading: number; time: number } | null = null
    const timer = window.setTimeout(() => {
      cleanupRef.current?.()
      cleanupRef.current = null
      setStatus('error')
      setMessage('No orientation readings received. Check browser permissions or try a phone.')
    }, 5000)
    const onOrientation = (event: DeviceOrientationEvent) => {
      if (event.alpha === null || event.beta === null || !Number.isFinite(event.alpha) || !Number.isFinite(event.beta)) return
      const now = performance.now()
      const compass = sensorCompassHeading(event)
      if (compass !== null) compassReading = { heading: compass, time: now }
      if (activeEvent && activeEvent !== event.type) return
      activeEvent = event.type
      if (now - lastUpdate < 100) return
      lastUpdate = now
      window.clearTimeout(timer)
      setStatus('ready')
      setMessage('')
      const gamma = event.gamma !== null && Number.isFinite(event.gamma) ? event.gamma : null
      const flat = gamma !== null
        && Math.cos(event.beta * Math.PI / 180) * Math.cos(gamma * Math.PI / 180) >= Math.cos(15 * Math.PI / 180)
      setReading({
        ...phoneDirection(event.alpha, event.beta),
        alpha: event.alpha,
        beta: event.beta,
        gamma,
        compass: flat && compassReading && now - compassReading.time < 1500 ? compassReading.heading : null,
        landscape: isLandscape(),
      })
    }
    window.addEventListener('deviceorientation', onOrientation)
    window.addEventListener('deviceorientationabsolute', onOrientation)
    cleanupRef.current = () => {
      window.clearTimeout(timer)
      window.removeEventListener('deviceorientation', onOrientation)
      window.removeEventListener('deviceorientationabsolute', onOrientation)
    }
  }

  const stop = () => {
    generationRef.current += 1
    cleanupRef.current?.()
    cleanupRef.current = null
    setStatus('idle')
    setReading(null)
    setNorthReference(null)
    setMessage('')
  }

  const canCalibrate = reading !== null && !reading.landscape
    && reading.bearing !== null
    && (reading.gamma === null
      ? Math.abs(reading.depression) <= 10
      : Math.cos(reading.beta * Math.PI / 180) * Math.cos(reading.gamma * Math.PI / 180) >= Math.cos(10 * Math.PI / 180))
  const heading = reading?.bearing !== null && reading?.bearing !== undefined && northReference !== null
    ? normalizeHeading(reading.bearing - northReference)
    : null
  const turn = direction?.bearing !== null && direction?.bearing !== undefined && heading !== null
    ? headingDifference(direction.bearing, heading)
    : null
  const tilt = direction && reading ? direction.depression - reading.depression : null

  return (
    <section className="pointing-guide" aria-label="Direction through Earth">
      <span className="eyebrow">Point toward the other location</span>
      {!direction ? (
        <>
          <p>Choose two different locations to calculate a direction.</p>
          {status !== 'idle' && <button type="button" className="guide-button" onClick={stop}>Stop phone guidance</button>}
        </>
      ) : (
        <>
          <div className="direction-values">
            <div>
              <span>True-north bearing</span>
              <strong>{direction.bearing === null ? 'Straight down' : `${Math.round(direction.bearing) % 360}° ${compassDirection(direction.bearing)}`}</strong>
            </div>
            <div>
              <span>Angle below horizontal</span>
              <strong>{direction.depression.toFixed(1)}° down</strong>
            </div>
          </div>
          <p>These directions apply at the selected starting location, not necessarily where you are now.</p>
          <p>Hold your phone in portrait with its screen facing up. Point its top edge toward the target and tilt it toward the ground.</p>
          {status === 'idle' || status === 'error' ? (
            <button type="button" className="guide-button" onClick={start}>Enable phone guidance</button>
          ) : (
            <button type="button" className="guide-button" onClick={stop}>Stop phone guidance</button>
          )}
          {status === 'waiting' && <p role="status">Waiting for orientation readings…</p>}
          {message && <p className="lookup-message" role="status">{message}</p>}
          {status === 'ready' && reading && (
            <>
              {reading.landscape ? (
                <p className="lookup-message">Rotate your phone to portrait to use guidance.</p>
              ) : (
                <>
                  <p>To calibrate, hold the phone flat with its top edge pointing to <strong>true north</strong>, then select Set north. Magnetic north can differ.</p>
                  <div className="sensor-visuals">
                    <Compass heading={northReference === null ? reading.compass : heading} calibrated={northReference !== null} />
                    {northReference !== null && reading.gamma !== null ? (
                      <AimingGlobe direction={direction} pose={{
                        alpha: reading.alpha,
                        beta: reading.beta,
                        gamma: reading.gamma,
                        northReference,
                      }} />
                    ) : (
                      <div className="aiming-visual aiming-placeholder">
                        <span className="visual-title">Aiming globe</span>
                        <p>{reading.gamma === null ? 'Full orientation readings are unavailable on this device.' : 'Set north to show the aiming globe.'}</p>
                      </div>
                    )}
                  </div>
                  {northReference === null && <p>Hold the phone flat for the approximate sensor compass. If north is unavailable, use another trusted reference.</p>}
                  <button type="button" className="guide-button" disabled={!canCalibrate} onClick={() => setNorthReference(reading.bearing)}>Set north</button>
                  {!canCalibrate && <p>Hold the phone flat to calibrate.</p>}
                  {northReference !== null && (
                    <div className="guidance-readout" aria-live="polite">
                      <strong>{turn === null
                        ? direction.bearing === null ? 'Bearing is not needed: aim straight down.' : 'Heading unavailable while pointing vertically.'
                        : Math.abs(turn) < 3 ? 'Approximately on bearing' : `Turn ${Math.round(Math.abs(turn))}° ${turn > 0 ? 'right' : 'left'}`}</strong>
                      <span>{tilt !== null && (Math.abs(tilt) < 3 ? 'Approximately on angle' : `Tilt ${Math.round(Math.abs(tilt))}° ${tilt > 0 ? 'down' : 'up'}`)}</span>
                    </div>
                  )}
                  <p>Sensor readings can drift or be inaccurate. Recalibrate when needed; this is approximate guidance, not navigation.</p>
                </>
              )}
            </>
          )}
        </>
      )}
    </section>
  )
}
