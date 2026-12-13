import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { projectForPhone, targetOnSphere } from './aiming'
import AimingGlobe from './AimingGlobe'

describe('phone-relative aiming globe', () => {
  const target = targetOnSphere({ bearing: 0, depression: 45, distance: 1 })
  const origin = { x: 0, y: 0, z: 1 }

  it('overlaps the points only facing the correct way along the chord', () => {
    const pose = { alpha: 0, beta: -45, gamma: 0, northReference: 0 }
    const start = projectForPhone(origin, pose)
    const end = projectForPhone(target, pose)
    expect(end.x).toBeCloseTo(start.x)
    expect(end.y).toBeCloseTo(start.y)
    expect(end.z).toBeGreaterThan(start.z)

    const opposite = { ...pose, alpha: 180, beta: 45 }
    const oppositeStart = projectForPhone(origin, opposite)
    const oppositeEnd = projectForPhone(target, opposite)
    expect(oppositeEnd.x).toBeCloseTo(oppositeStart.x)
    expect(oppositeEnd.y).toBeCloseTo(oppositeStart.y)
    expect(oppositeEnd.z).toBeLessThan(oppositeStart.z)
  })

  it('accounts for heading calibration and phone roll', () => {
    const north = { alpha: 0, beta: 0, gamma: 0, northReference: 0 }
    const east = { ...north, alpha: -90 }
    expect(projectForPhone(target, east).x).toBeLessThan(0)
    expect(projectForPhone(target, { ...east, northReference: 90 }).x).toBeCloseTo(0)
    expect(projectForPhone(origin, { ...north, gamma: 90 }).x).toBeCloseTo(-1)
  })

  it('places an antipodal target opposite the origin', () => {
    const opposite = targetOnSphere({ bearing: null, depression: 90, distance: 1 })
    expect(opposite.x).toBeCloseTo(0)
    expect(opposite.y).toBeCloseTo(0)
    expect(opposite.z).toBeCloseTo(-1)
  })

  it('keeps the start visible in front without reversing the aiming direction', () => {
    const direction = { bearing: 0, depression: 45, distance: 1 }
    const pose = { alpha: 0, beta: -45, gamma: 0, northReference: 0 }
    const aligned = renderToStaticMarkup(createElement(AimingGlobe, { direction, pose }))
    const opposite = renderToStaticMarkup(createElement(AimingGlobe, {
      direction,
      pose: { ...pose, alpha: 180, beta: 45 },
    }))

    for (const html of [aligned, opposite]) {
      expect(html.indexOf('class="aiming-target"')).toBeGreaterThan(-1)
      expect(html.indexOf('class="aiming-origin"')).toBeGreaterThan(html.indexOf('class="aiming-target"'))
    }
    expect(aligned).toContain('Approximately aligned')
    expect(opposite).toContain('Point the other way')
  })
})
