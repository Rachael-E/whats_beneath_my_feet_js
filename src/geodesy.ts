import { Cartesian3, Matrix4, Transforms } from 'cesium'

export type GeoPoint = { lat: number; lon: number }
export type EarthDirection = { bearing: number | null; depression: number; distance: number }

export function directionThroughEarth(first: GeoPoint, second: GeoPoint): EarthDirection | null {
  const origin = Cartesian3.fromDegrees(first.lon, first.lat)
  const destination = Cartesian3.fromDegrees(second.lon, second.lat)
  const difference = Cartesian3.subtract(destination, origin, new Cartesian3())
  const distance = Cartesian3.magnitude(difference)
  if (distance < 1) return null

  const localFrame = Transforms.eastNorthUpToFixedFrame(origin)
  const inverse = Matrix4.inverseTransformation(localFrame, new Matrix4())
  const local = Matrix4.multiplyByPointAsVector(inverse, difference, new Cartesian3())
  const horizontal = Math.hypot(local.x, local.y)
  const bearing = horizontal / distance < 1e-8
    ? null
    : ((Math.atan2(local.x, local.y) * 180 / Math.PI) + 360) % 360
  return {
    bearing,
    depression: Math.atan2(-local.z, horizontal) * 180 / Math.PI,
    distance,
  }
}

export function distanceThroughEarth(first: GeoPoint, second: GeoPoint): number {
  const firstCartesian = Cartesian3.fromDegrees(first.lon, first.lat)
  const secondCartesian = Cartesian3.fromDegrees(second.lon, second.lat)
  return Cartesian3.distance(firstCartesian, secondCartesian)
}

export function formatDistance(metres: number): string {
  return metres >= 1000
    ? `${(metres / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })} km`
    : `${Math.round(metres)} m`
}
