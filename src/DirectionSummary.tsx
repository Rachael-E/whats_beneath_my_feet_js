import type { EarthDirection } from './geodesy'

function compassDirection(bearing: number): string {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return names[Math.round(bearing / 45) % names.length]
}

export default function DirectionSummary({ direction, startingLocation }: { direction: EarthDirection | null; startingLocation?: string }) {
  const title = `Orientation relative to ${startingLocation ?? 'starting location'}`
  return (
    <section className="direction-summary" aria-label={title}>
      <span className="eyebrow">{title}</span>
      {direction ? (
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
      ) : <p>Choose two different locations to calculate a direction.</p>}
    </section>
  )
}
