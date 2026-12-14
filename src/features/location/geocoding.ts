/**
 * Place search and reverse geocoding with Photon (OpenStreetMap data, free,
 * no key), which finds specific spots — a hill, a ward, a campsite — not just
 * towns. Time zone and elevation for a chosen point come from Open-Meteo.
 */
import { deviceTimeZone } from '@/lib/time'
import type { Location } from '@/lib/types'

const PHOTON = 'https://photon.komoot.io'

/** A search hit before its time zone and elevation are known. */
export interface Place {
  name: string
  detail: string
  latitude: number
  longitude: number
  countryCode?: string
}

interface PhotonFeature {
  properties: Record<string, string | undefined>
  geometry: { coordinates: [number, number] }
}

type Fetch = (url: string) => Promise<Response>

const capitalise = (s: string) => s.charAt(0).toLocaleUpperCase('vi') + s.slice(1)

function detailOf(p: PhotonFeature['properties'], name: string): string {
  const parts = [p.street, p.district, p.county, p.city, p.state, p.country].filter(
    (x): x is string => !!x && x.toLowerCase() !== name.toLowerCase(),
  )
  return [...new Set(parts)].join(', ')
}

/**
 * Places matching `query`, nearest to `near` first when given. Empty for
 * queries under 2 characters. Throws a Vietnamese message on failure.
 */
export async function searchPlaces(
  query: string,
  near?: { latitude: number; longitude: number },
  fetchImpl: Fetch = fetch,
): Promise<Place[]> {
  const q = query.trim()
  if (q.length < 2) return []
  const params = new URLSearchParams({ q, limit: '8', lang: 'default' })
  if (near) {
    params.set('lat', String(near.latitude))
    params.set('lon', String(near.longitude))
  }
  let res: Response
  try {
    res = await fetchImpl(`${PHOTON}/api/?${params}`)
  } catch {
    throw new Error('Không tìm địa điểm được. Kiểm tra kết nối mạng.')
  }
  if (!res.ok) throw new Error(`Không tìm địa điểm được (lỗi ${res.status}).`)
  const { features = [] } = (await res.json()) as { features?: PhotonFeature[] }

  const seen = new Set<string>()
  const places: Place[] = []
  for (const f of features) {
    const raw = f.properties.name ?? f.properties.street ?? f.properties.city
    if (!raw) continue
    const name = capitalise(raw)
    const detail = detailOf(f.properties, raw)
    const key = `${name}|${detail}`
    if (seen.has(key)) continue
    seen.add(key)
    const [longitude, latitude] = f.geometry.coordinates
    places.push({ name, detail, latitude, longitude, countryCode: f.properties.countrycode })
  }
  return places
}

/** Turn a search hit into a Location, looking up its time zone and elevation. */
export async function placeToLocation(place: Place, fetchImpl: Fetch = fetch): Promise<Location> {
  const { countryCode, ...rest } = place
  let timezone = countryCode === 'VN' ? 'Asia/Ho_Chi_Minh' : deviceTimeZone()
  let elevation = 0
  try {
    const params = new URLSearchParams({
      latitude: String(place.latitude),
      longitude: String(place.longitude),
      timezone: 'auto',
      forecast_days: '1',
    })
    const res = await fetchImpl(`https://api.open-meteo.com/v1/forecast?${params}`)
    if (res.ok) {
      const body = (await res.json()) as { timezone?: string; elevation?: number }
      if (body.timezone) timezone = body.timezone
      if (typeof body.elevation === 'number') elevation = body.elevation
    }
  } catch {
    // Keep the fallbacks.
  }
  return { ...rest, timezone, elevation, source: 'search' }
}

/** A short name for a GPS point (ward or district) and the city below it, or null. */
export async function reverseGeocode(
  latitude: number,
  longitude: number,
  fetchImpl: Fetch = fetch,
): Promise<{ name: string; detail: string } | null> {
  try {
    const params = new URLSearchParams({ lat: String(latitude), lon: String(longitude), limit: '1', lang: 'default' })
    const res = await fetchImpl(`${PHOTON}/reverse?${params}`)
    if (!res.ok) return null
    const { features = [] } = (await res.json()) as { features?: PhotonFeature[] }
    const p = features[0]?.properties
    if (!p) return null
    const name = p.district ?? p.locality ?? p.city ?? p.name
    if (!name) return null
    return { name, detail: [p.city, p.state, p.country].filter((x) => x && x !== name).join(', ') }
  } catch {
    return null
  }
}
