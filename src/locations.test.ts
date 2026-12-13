import { describe, expect, it } from 'vitest'
import { cities } from './locations'

describe('built-in cities', () => {
  it('includes the requested locations with coordinates in the correct region', () => {
    const expected = [
      ['linlithgow', 56, -4], ['tokyo', 36, 140], ['sydney', -34, 151],
      ['canberra', -35, 149], ['melbourne', -38, 145], ['brisbane', -27, 153],
      ['perth', -32, 116], ['athens', 38, 24], ['newcastle', 55, -2],
      ['new-york', 41, -74], ['trondheim', 63, 10], ['london', 52, 0],
      ['cape-town', -34, 18], ['brasilia', -16, -48], ['san-francisco', 38, -122],
      ['reykjavik', 64, -22],
    ] as const

    expect(cities.map((city) => city.id)).toEqual(expected.map(([id]) => id))
    for (const [id, lat, lon] of expected) {
      const city = cities.find((item) => item.id === id)
      expect(city).toBeDefined()
      expect(city?.lat).toBeCloseTo(lat, 0)
      expect(city?.lon).toBeCloseTo(lon, 0)
    }
  })
})
