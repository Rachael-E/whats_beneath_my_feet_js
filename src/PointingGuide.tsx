import { useEffect, useRef, useState } from 'react'
import type { EarthDirection } from './geodesy'
import { headingDifference, normalizeHeading, phoneDirection, type PhoneDirection } from './orientation'

type Reading = PhoneDirection & { landscape: boolean }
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
    let lastUpdate = 0
    const timer = window.setTimeout(() => {
      cleanupRef.current?.()
      cleanupRef.current = null
      setStatus('error')
      setMessage('No orientation readings received. Check browser permissions or try a phone.')
    }, 5000)
    const onOrientation = (event: DeviceOrientationEvent) => {
      if (event.alpha === null || event.beta === null || !Number.isFinite(event.alpha) || !Number.isFinite(event.beta)) return
      if (activeEvent && activeEvent !== event.type) return
      activeEvent = event.type
      const now = performance.now()
      if (now - lastUpdate < 100) return
      lastUpdate = now
      window.clearTimeout(timer)
      setStatus('ready')
      setMessage('')
      setReading({ ...phoneDirection(event.alpha, event.beta), landscape: isLandscape() })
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
    && reading.bearing !== null && Math.abs(reading.depression) <= 10
  const heading = reading?.bearing !== null && reading?.bearing !== undefined && northReference !== null
    ? normalizeHeading(reading.bearing - northReference)
    : null
  const turn = direction?.bearing !== null && direction?.bearing !== undefined && heading !== null
    ? headingDifference(direction.bearing, heading)
    : null
  const tilt = direction && reading ? direction.depression - reading.depression : null

  return (
    <section className="pointing-guide" aria-label="Direction through Earth">
      <span className="eyebrow">Point toward the other city</span>
      {!direction ? (
        <>
          <p>Choose two different cities to calculate a direction.</p>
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
          <p>These directions apply at the selected starting city, not necessarily where you are now.</p>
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
                  <button type="button" className="guide-button" disabled={!canCalibrate} onClick={() => setNorthReference(reading.bearing)}>Set north</button>
                  {!canCalibrate && <p>Hold the top edge approximately horizontal to calibrate.</p>}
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
