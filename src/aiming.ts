import type { EarthDirection } from './geodesy'

export type Vector3 = { x: number; y: number; z: number }
export type PhonePose = { alpha: number; beta: number; gamma: number; northReference: number }

export function targetOnSphere(direction: EarthDirection): Vector3 {
  const angle = 2 * direction.depression * Math.PI / 180
  const bearing = (direction.bearing ?? 0) * Math.PI / 180
  return {
    x: Math.sin(angle) * Math.sin(bearing),
    y: Math.sin(angle) * Math.cos(bearing),
    z: Math.cos(angle),
  }
}

export function projectForPhone(point: Vector3, pose: PhonePose): Vector3 {
  const alpha = (pose.alpha + pose.northReference) * Math.PI / 180
  const beta = pose.beta * Math.PI / 180
  const gamma = pose.gamma * Math.PI / 180
  const ca = Math.cos(alpha), sa = Math.sin(alpha)
  const cb = Math.cos(beta), sb = Math.sin(beta)
  const cg = Math.cos(gamma), sg = Math.sin(gamma)
  const right = { x: ca * cg - sa * sb * sg, y: sa * cg + ca * sb * sg, z: -cb * sg }
  const forward = { x: -sa * cb, y: ca * cb, z: sb }
  const up = { x: ca * sg + sa * sb * cg, y: sa * sg - ca * sb * cg, z: cb * cg }
  const dot = (axis: Vector3) => point.x * axis.x + point.y * axis.y + point.z * axis.z
  return { x: dot(right), y: dot(up), z: dot(forward) }
}
