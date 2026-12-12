import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearCitySearchCache, searchCities } from './geocoding'

const response = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  clearCitySearchCache()
})

describe('city geocoding', () => {
  it('searches only when called and caches normalized queries', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response([
      { place_id: 1, display_name: 'Edinburgh, Scotland', lat: '55.9533', lon: '-3.1883', type: 'city' },
    ]))
    vi.stubGlobal('fetch', fetchMock)

    const first = await searchCities('Edinburgh')
    const second = await searchCities('  edinburgh  ')

    expect(first).toEqual(second)
    expect(first[0]).toMatchObject({ name: 'Edinburgh, Scotland', lat: 55.9533, lon: -3.1883 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('coalesces concurrent searches for the same city', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response([
      { place_id: 1, display_name: 'Edinburgh, Scotland', lat: '55.9533', lon: '-3.1883', type: 'city' },
    ]))
    vi.stubGlobal('fetch', fetchMock)

    await Promise.all([searchCities('Edinburgh'), searchCities(' Edinburgh ')])

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('spaces distinct provider requests by at least 1.1 seconds', async () => {
    vi.useFakeTimers()
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(response([])))
    vi.stubGlobal('fetch', fetchMock)

    const first = searchCities('Edinburgh')
    await vi.advanceTimersByTimeAsync(0)
    await first

    const second = searchCities('Sydney')
    await vi.advanceTimersByTimeAsync(1099)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(1)
    await second
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('surfaces provider errors instead of returning an empty success', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({}, 429)))
    await expect(searchCities('Edinburgh')).rejects.toThrow('HTTP 429')
  })
})
