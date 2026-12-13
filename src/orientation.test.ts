import { describe, expect, it } from 'vitest'
import { headingDifference, phoneDirection, sensorCompassHeading } from './orientation'

describe('portrait phone orientation', () => {
  it('uses the top edge and the W3C alpha convention', () => {
    expect(phoneDirection(90, 0).bearing).toBeCloseTo(270)
    expect(phoneDirection(0, -45).depression).toBeCloseTo(45)
  })

  describe('sensor compass', () => {
    const relative = { type: 'deviceorientation', absolute: false, alpha: 90, beta: 0 }

    it('does not interpret a relative orientation as north', () => {
      expect(sensorCompassHeading(relative)).toBeNull()
    })

    it('uses an absolute event or a valid platform compass heading', () => {
      expect(sensorCompassHeading({ ...relative, type: 'deviceorientationabsolute' })).toBe(270)
      expect(sensorCompassHeading({ ...relative, absolute: true })).toBe(270)
      expect(sensorCompassHeading({ ...relative, webkitCompassHeading: 42, webkitCompassAccuracy: 10 })).toBe(42)
      expect(sensorCompassHeading({ ...relative, webkitCompassHeading: 42, webkitCompassAccuracy: -1 })).toBeNull()
    })
  })

  it('does not report a bearing when the top edge points straight down', () => {
    const direction = phoneDirection(0, -90)
    expect(direction.bearing).toBeNull()
    expect(direction.depression).toBeCloseTo(90)
  })

  it('handles a phone tilted beyond vertical', () => {
    const direction = phoneDirection(0, -135)
    expect(direction.bearing).toBeCloseTo(180)
    expect(direction.depression).toBeCloseTo(45)
  })

  it('takes the shortest turn across north', () => {
    expect(headingDifference(5, 355)).toBe(10)
    expect(headingDifference(355, 5)).toBe(-10)
  })
})
