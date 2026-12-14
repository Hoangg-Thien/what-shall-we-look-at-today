import type { Location } from '../types'

interface GeocodingResult {
  name: string
  latitude: number
  longitude: number
  elevation?: number
  timezone?: string
  country?: string
  admin1?: string
}

/** GeoNames sometimes spells Đ with the Icelandic Ð (U+00D0); Vietnamese uses U+0110. */
function fixVietnamese(s: string): string {
  return s.replace(/Ð/g, 'Đ').replace(/ð/g, 'đ')
}

/** Places matching `query` via Open-Meteo geocoding. Empty for queries under 2 characters. */
export async function searchLocations(
  query: string,
  fetchImpl: (url: string) => Promise<Response> = fetch,
): Promise<Location[]> {
  const name = query.trim()
  if (name.length < 2) return []
  const params = new URLSearchParams({ name, count: '8', language: 'vi', format: 'json' })
  let res: Response
  try {
    res = await fetchImpl(`https://geocoding-api.open-meteo.com/v1/search?${params}`)
  } catch {
    throw new Error('Không tìm địa điểm được. Kiểm tra kết nối mạng.')
  }
  if (!res.ok) throw new Error(`Không tìm địa điểm được (lỗi ${res.status}).`)
  const body = (await res.json()) as { results?: GeocodingResult[] }
  return (body.results ?? []).map((r) => ({
    name: fixVietnamese(r.name),
    latitude: r.latitude,
    longitude: r.longitude,
    elevation: r.elevation ?? 0,
    timezone: r.timezone ?? 'UTC',
    source: 'search' as const,
    detail: [r.admin1, r.country].filter(Boolean).map((s) => fixVietnamese(s!)).join(', '),
  }))
}
