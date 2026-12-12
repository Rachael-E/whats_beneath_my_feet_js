import { describe, expect, it } from 'vitest'
import { directionThroughEarth, distanceThroughEarth } from './geodesy'

describe('WGS84 distance calculation', () => {
  it('returns zero for the same city coordinates', () => {
    const city = { lat: 55.9533, lon: -3.1883 }
    expect(distanceThroughEarth(city, city)).toBe(0)
  })

  describe('through-Earth pointing direction', () => {
    it('points east and 45 degrees down to a quarter of the equator', () => {
      const direction = directionThroughEarth({ lat: 0, lon: 0 }, { lat: 0, lon: 90 })
      expect(direction?.bearing).toBeCloseTo(90, 6)
      expect(direction?.depression).toBeCloseTo(45, 6)
    })

    it('points straight down without a compass bearing at the equatorial antipode', () => {
      const direction = directionThroughEarth({ lat: 0, lon: 0 }, { lat: 0, lon: 180 })
      expect(direction?.bearing).toBeNull()
      expect(direction?.depression).toBeCloseTo(90, 6)
    })

    it('has no direction when the positions coincide', () => {
      expect(directionThroughEarth({ lat: 55, lon: -3 }, { lat: 55, lon: -3 })).toBeNull()
    })

    it('changes bearing when origin and destination are reversed', () => {
      const direction = directionThroughEarth({ lat: 0, lon: 90 }, { lat: 0, lon: 0 })
      expect(direction?.bearing).toBeCloseTo(270, 6)
      expect(direction?.depression).toBeCloseTo(45, 6)
    })
  })

  it('returns the approximate diameter between antipodal equatorial points', () => {
    const distance = distanceThroughEarth({ lat: 0, lon: 0 }, { lat: 0, lon: 180 })
    expect(distance).toBeCloseTo(12_756_274, -3)
  })
})
