import { projectForPhone, targetOnSphere, type PhonePose, type Vector3 } from './aiming'
import type { EarthDirection } from './geodesy'

const radius = 90
const center = 100

function gridLines(): Vector3[][] {
  const lines: Vector3[][] = []
  for (const latitude of [-60, -30, 0, 30, 60]) {
    const lat = latitude * Math.PI / 180
    lines.push(Array.from({ length: 73 }, (_, i) => {
      const lon = i * Math.PI / 36
      return { x: Math.cos(lat) * Math.sin(lon), y: Math.cos(lat) * Math.cos(lon), z: Math.sin(lat) }
    }))
  }
  for (const longitude of [0, 30, 60, 90, 120, 150]) {
    const lon = longitude * Math.PI / 180
    lines.push(Array.from({ length: 73 }, (_, i) => {
      const angle = i * Math.PI / 36
      return { x: Math.cos(angle) * Math.sin(lon), y: Math.cos(angle) * Math.cos(lon), z: Math.sin(angle) }
    }))
  }
  return lines
}

const grid = gridLines()

export default function AimingGlobe({ direction, pose }: { direction: EarthDirection; pose: PhonePose }) {
  const project = (point: Vector3) => {
    const p = projectForPhone(point, pose)
    return { x: center + p.x * radius, y: center - p.y * radius, depth: p.z }
  }
  const origin = project({ x: 0, y: 0, z: 1 })
  const target = project(targetOnSphere(direction))
  const distanceOnScreen = Math.hypot(target.x - origin.x, target.y - origin.y)
  const overlapping = distanceOnScreen < radius * 2 * Math.sin(direction.depression * Math.PI / 180) * Math.sin(3 * Math.PI / 180)
  const aligned = overlapping && target.depth > origin.depth

  return (
    <div className="aiming-visual">
      <span className="visual-title">Aiming globe</span>
      <svg viewBox="0 0 200 200" role="img" aria-label="Transparent schematic globe viewed along the phone's top edge. The blue start is drawn in front of the outlined orange destination. Point the phone until the markers overlap.">
        <circle cx={center} cy={center} r={radius} className="aiming-sphere" />
        {grid.map((line, index) => (
          <polyline
            key={index}
            points={line.map((point) => {
              const p = project(point)
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
            }).join(' ')}
            className="aiming-grid"
          />
        ))}
        <line x1={origin.x} y1={origin.y} x2={target.x} y2={target.y} className="aiming-line" />
        <circle cx={target.x} cy={target.y} r="8" className="aiming-target" />
        <circle cx={origin.x} cy={origin.y} r="5" className="aiming-origin" />
      </svg>
      <span className="visual-caption">Looking along the phone&apos;s top edge</span>
      <span className="visual-caption">{aligned ? 'Approximately aligned' : overlapping ? 'Point the other way' : 'Overlap the markers to aim'}</span>
      <span className="visual-legend"><span>● Start (front)</span> <span>○ Destination (behind)</span></span>
    </div>
  )
}
