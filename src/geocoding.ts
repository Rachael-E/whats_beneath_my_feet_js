const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search'
const MIN_REQUEST_INTERVAL_MS = 1100

export type CityResult = {
  id: string
  name: string
  lat: number
  lon: number
  type: string
}

const cache = new Map<string, CityResult[]>()
const inFlight = new Map<string, Promise<CityResult[]>>()
let nextAllowedAt = 0
let requestQueue: Promise<void> = Promise.resolve()

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function parseResults(value: unknown): CityResult[] {
  if (!Array.isArray(value)) throw new Error('The geocoder returned an unexpected response.')
  return value.flatMap((item): CityResult[] => {
    if (!isRecord(item)) return []
    const lat = typeof item.lat === 'string' ? Number(item.lat) : NaN
    const lon = typeof item.lon === 'string' ? Number(item.lon) : NaN
    if (
      (typeof item.place_id !== 'string' && typeof item.place_id !== 'number')
      || typeof item.display_name !== 'string'
      || !Number.isFinite(lat)
      || !Number.isFinite(lon)
    ) return []
    return [{
      id: String(item.place_id),
      name: item.display_name,
      lat,
      lon,
      type: typeof item.type === 'string' ? item.type : 'place',
    }]
  })
}

function scheduleRequest<T>(request: () => Promise<T>): Promise<T> {
  const scheduled = requestQueue.then(async () => {
    const delay = Math.max(0, nextAllowedAt - Date.now())
    if (delay > 0) await new Promise<void>((resolve) => setTimeout(resolve, delay))
    nextAllowedAt = Date.now() + MIN_REQUEST_INTERVAL_MS
    return request()
  })
  requestQueue = scheduled.then(() => undefined, () => undefined)
  return scheduled
}

export async function searchCities(query: string): Promise<CityResult[]> {
  const normalizedQuery = query.trim()
  if (!normalizedQuery) throw new Error('Enter a city or place to search.')

  const cacheKey = normalizedQuery.toLowerCase()
  const cached = cache.get(cacheKey)
  if (cached) return cached
  const pending = inFlight.get(cacheKey)
  if (pending) return pending

  const request = scheduleRequest(async () => {
    const url = new URL(NOMINATIM_URL)
    url.searchParams.set('format', 'jsonv2')
    url.searchParams.set('addressdetails', '1')
    url.searchParams.set('limit', '5')
    url.searchParams.set('q', normalizedQuery)

    const response = await fetch(url, {
      headers: { 'Accept-Language': 'en' },
      referrerPolicy: 'no-referrer-when-downgrade',
    })
    if (!response.ok) throw new Error(`The place search failed (HTTP ${response.status}).`)

    const results = parseResults(await response.json())
    cache.set(cacheKey, results)
    return results
  })
  inFlight.set(cacheKey, request)
  try {
    return await request
  } finally {
    inFlight.delete(cacheKey)
  }
}

export function clearCitySearchCache(): void {
  cache.clear()
  inFlight.clear()
  nextAllowedAt = 0
  requestQueue = Promise.resolve()
}
