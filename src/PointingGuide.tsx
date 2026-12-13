import { useEffect, useRef, useState } from 'react'
import type { EarthDirection } from './geodesy'
import AimingGlobe from './AimingGlobe'
import { headingDifference, normalizeHeading } from './orientation'
import { usePhoneOrientation } from './usePhoneOrientation'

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

export default function PointingGuide({
  direction,
  isAiming,
  onViewChange,
}: {
  direction: EarthDirection
  isAiming: boolean
  onViewChange: (isAiming: boolean) => void
}) {
  const { status, message, reading, start, stop } = usePhoneOrientation()
  const [northReference, setNorthReference] = useState<number | null>(null)
  const entryRef = useRef<HTMLButtonElement>(null)
  const wasAimingRef = useRef(false)

  useEffect(() => {
    if (!isAiming && wasAimingRef.current) entryRef.current?.focus()
    wasAimingRef.current = isAiming
  }, [isAiming])

  const startGuidance = () => {
    setNorthReference(null)
    void start()
  }

  const canCalibrate = reading !== null && !reading.landscape
    && reading.bearing !== null
    && (reading.gamma === null
      ? Math.abs(reading.depression) <= 10
      : Math.cos(reading.beta * Math.PI / 180) * Math.cos(reading.gamma * Math.PI / 180) >= Math.cos(10 * Math.PI / 180))
  const heading = reading?.bearing !== null && reading?.bearing !== undefined && northReference !== null
    ? normalizeHeading(reading.bearing - northReference)
    : null
  const turn = direction.bearing !== null && heading !== null
    ? headingDifference(direction.bearing, heading)
    : null
  const tilt = reading ? direction.depression - reading.depression : null

  if (!isAiming) {
    return (
      <div className="pointing-entry">
        <button type="button" className="guide-button" ref={entryRef} onClick={() => {
          onViewChange(true)
          startGuidance()
        }}>Point toward destination</button>
        <span>Uses phone orientation</span>
      </div>
    )
  }

  return (
    <section className="pointing-guide" aria-label="Phone pointing guidance">
      <div className="pointing-header">
        <button type="button" className="guide-button" autoFocus onClick={() => {
          stop()
          setNorthReference(null)
          onViewChange(false)
        }}>Back to map</button>
        <span className="eyebrow">Point toward the other location</span>
      </div>
      {status === 'waiting' && <p role="status">Requesting access or waiting for orientation readings…</p>}
      {message && <p className="lookup-message" role="status">{message}</p>}
      {(status === 'idle' || status === 'error') && (
        <>
          <p>Orientation access is requested where required. Your browser may remember a previous choice and not show a prompt.</p>
          <button type="button" className="guide-button" onClick={startGuidance}>Retry phone guidance</button>
        </>
      )}
      {status === 'ready' && reading && (
        reading.landscape ? (
          <p className="lookup-message">Rotate your phone to portrait to use guidance.</p>
        ) : (
          <>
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
            {northReference === null && <p>Hold the phone flat, screen up, with its top edge pointing to <strong>true north</strong> using a trusted reference, then select Set north. The sensor compass may show magnetic north.</p>}
            <button type="button" className="guide-button" disabled={!canCalibrate} title="Hold the phone flat to calibrate" onClick={() => setNorthReference(reading.bearing)}>
              {northReference === null ? 'Set north' : 'Recalibrate north'}
            </button>
            {northReference === null && !canCalibrate && <p>Hold the phone flat to calibrate.</p>}
            {northReference !== null && (
              <>
                <p>Point the phone&apos;s top edge toward the target and tilt it toward the ground.</p>
                <div className="guidance-readout" aria-live="polite">
                  <span>{turn === null
                    ? direction.bearing === null ? 'Aim straight down' : 'Heading unavailable'
                    : Math.abs(turn) < 3 ? 'Near bearing' : `Turn ${Math.round(Math.abs(turn))}° ${turn > 0 ? 'right' : 'left'}`}</span>
                  <span>{tilt !== null && (Math.abs(tilt) < 3 ? 'Near angle' : `Tilt ${Math.round(Math.abs(tilt))}° ${tilt > 0 ? 'down' : 'up'}`)}</span>
                </div>
              </>
            )}
          </>
        )
      )}
    </section>
  )
}
