/** Encode a place and night in the URL so a link opens the same view. */
import type { Location } from './types'

const round5 = (x: number) => Math.round(x * 1e5) / 1e5

function isTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

function isDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}

function coordsName(lat: number, lon: number): string {
  return `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'B' : 'N'}, ${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'Đ' : 'T'}`
}

/** Query string (without "?") for the place and the night's date. */
export function encodeShare(location: Location, date: string): string {
  const p = new URLSearchParams()
  p.set('n', location.name)
  if (location.detail) p.set('d', location.detail)
  p.set('lat', String(round5(location.latitude)))
  p.set('lon', String(round5(location.longitude)))
  if (location.elevation) p.set('el', String(Math.round(location.elevation)))
  p.set('tz', location.timezone)
  p.set('date', date)
  return p.toString()
}

/** Place and date from a query string; each is null when missing or invalid. */
export function decodeShare(search: string): { location: Location | null; date: string | null } {
  const p = new URLSearchParams(search)
  const dateParam = p.get('date')
  const date = dateParam && isDate(dateParam) ? dateParam : null

  const lat = Number(p.get('lat'))
  const lon = Number(p.get('lon'))
  const tz = p.get('tz') ?? ''
  const valid =
    p.has('lat') && p.has('lon') && Number.isFinite(lat) && Number.isFinite(lon) &&
    Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && isTimeZone(tz)
  if (!valid) return { location: null, date }

  const el = Number(p.get('el') ?? 0)
  const location: Location = {
    name: p.get('n')?.trim() || coordsName(lat, lon),
    latitude: lat,
    longitude: lon,
    elevation: Number.isFinite(el) ? el : 0,
    timezone: tz,
    source: 'link',
  }
  const detail = p.get('d')?.trim()
  if (detail) location.detail = detail
  return { location, date }
}
