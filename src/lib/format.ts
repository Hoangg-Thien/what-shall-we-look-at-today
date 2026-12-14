import { localDateString } from './time'

/** Display formatting, Vietnamese. Pure functions; pass the location's time zone for times. */

const DIRECTIONS = ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc'] as const

/** 8-point compass name for an azimuth in degrees (0 = north, 90 = east). */
export function azimuthToDirection(azimuth: number): string {
  const a = ((azimuth % 360) + 360) % 360
  return DIRECTIONS[Math.round(a / 45) % 8]
}

const timeFormatters = new Map<string, Intl.DateTimeFormat>()

/** "HH:mm" in 24-hour time, or "—" when the time is missing. */
export function formatTime(date: Date | null | undefined, timeZone: string): string {
  if (!date) return '—'
  let f = timeFormatters.get(timeZone)
  if (!f) {
    f = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    timeFormatters.set(timeZone, f)
  }
  return f.format(date)
}

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const

/** "T2, 14/12" — short Vietnamese weekday and day/month in the given zone. */
export function formatDate(date: Date, timeZone: string): string {
  const [y, m, d] = localDateString(date, timeZone).split('-').map(Number)
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return `${weekday}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`
}

/** Whole degrees: "42°". */
export function formatAltitude(degrees: number): string {
  return `${Math.round(degrees)}°`
}

/** Magnitude with one decimal and a real minus sign: "−2.3". */
export function formatMagnitude(mag: number): string {
  const s = (Math.round(mag * 10) / 10).toFixed(1)
  return s.startsWith('-') ? `−${s.slice(1)}` : s
}

/** Fraction 0–1 as a whole percent: "26%". */
export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`
}
