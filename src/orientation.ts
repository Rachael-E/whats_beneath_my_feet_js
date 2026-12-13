export type PhoneDirection = { bearing: number | null; depression: number }

export function normalizeHeading(degrees: number): number {
  return ((degrees % 360) + 360) % 360
}

export function headingDifference(target: number, current: number): number {
  return ((target - current + 540) % 360) - 180
}

// In portrait, the phone's top edge is its positive Y axis. In the Z-X'-Y''
// device-orientation rotation, that axis is independent of gamma.
export function phoneDirection(alpha: number, beta: number): PhoneDirection {
  const radians = beta * Math.PI / 180
  const horizontal = Math.cos(radians)
  const vertical = Math.sin(radians)
  return {
    bearing: Math.abs(horizontal) < 1e-6
      ? null
      : normalizeHeading(-alpha + (horizontal < 0 ? 180 : 0)),
    depression: -Math.atan2(vertical, Math.abs(horizontal)) * 180 / Math.PI,
  }
}

type CompassEvent = Pick<DeviceOrientationEvent, 'type' | 'alpha' | 'beta' | 'absolute'> & {
  webkitCompassHeading?: number
  webkitCompassAccuracy?: number
}

export function sensorCompassHeading(event: CompassEvent): number | null {
  const { webkitCompassHeading, webkitCompassAccuracy } = event
  if (typeof webkitCompassHeading === 'number' && Number.isFinite(webkitCompassHeading)
    && webkitCompassHeading >= 0 && webkitCompassHeading < 360
    && (webkitCompassAccuracy === undefined || (Number.isFinite(webkitCompassAccuracy) && webkitCompassAccuracy >= 0))) {
    return webkitCompassHeading
  }
  if ((event.absolute || event.type === 'deviceorientationabsolute')
    && event.alpha !== null && event.beta !== null
    && Number.isFinite(event.alpha) && Number.isFinite(event.beta)) {
    return phoneDirection(event.alpha, event.beta).bearing
  }
  return null
}
