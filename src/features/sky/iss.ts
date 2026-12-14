/**
 * Visible passes of the International Space Station. Orbital elements (TLE)
 * come from CelesTrak (free, CORS-enabled) and are cached for offline use;
 * positions come from the SGP4 model in satellite.js (v6: plain JS, no WebAssembly).
 *
 * A pass counts while the ISS is at least 10° up, lit by the Sun, and the
 * observer's sky is dark enough (Sun below −6°) to see it.
 */
import { degreesToRadians, ecfToLookAngles, eciToEcf, gstime, propagate, twoline2satrec, type SatRec } from 'satellite.js'
import { Body, Equator, GeoVector, Horizon } from 'astronomy-engine'
import { observerFor } from './sky'
import type { IssInfo, IssPass, Location, NightWindow } from '@/lib/types'

export interface Tle {
  line1: string
  line2: string
}

export const TLE_URL = 'https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE'
export const TLE_CACHE_KEY = 'toi-nay-ngam-gi:iss-tle'
/** Refetch elements older than this; the ISS reboosts and drifts within days. */
const TLE_FRESH_MS = 12 * 3_600_000
/** Too old to trust at all. */
const TLE_MAX_AGE_MS = 14 * 86_400_000

const MIN_ELEVATION = 10
const SUN_DARK_ENOUGH = -6
const RAD = 180 / Math.PI

export function parseTle(text: string): Tle | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim())
  const line1 = lines.find((l) => l.startsWith('1 '))
  const line2 = lines.find((l) => l.startsWith('2 '))
  return line1 && line2 ? { line1, line2 } : null
}

function browserStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}

/** Current ISS elements: cached if fresh, else downloaded, else a stale cache. */
export async function fetchIssTle(
  fetchImpl: (url: string) => Promise<Response> = fetch,
  storage: Storage | undefined = browserStorage(),
  now: Date = new Date(),
): Promise<Tle> {
  let cached: { tle: Tle; fetchedAt: number } | null = null
  try {
    const raw = storage?.getItem(TLE_CACHE_KEY)
    if (raw) cached = JSON.parse(raw)
  } catch {
    cached = null
  }
  const age = cached ? now.getTime() - cached.fetchedAt : Infinity
  if (cached && age < TLE_FRESH_MS) return cached.tle

  try {
    const res = await fetchImpl(TLE_URL)
    const tle = res.ok ? parseTle(await res.text()) : null
    if (!tle) throw new Error('bad response')
    try {
      storage?.setItem(TLE_CACHE_KEY, JSON.stringify({ tle, fetchedAt: now.getTime() }))
    } catch {
      // No storage: fine, just no offline copy.
    }
    return tle
  } catch {
    if (cached && age < TLE_MAX_AGE_MS) return cached.tle
    throw new Error('Không tải được quỹ đạo ISS. Kiểm tra kết nối mạng.')
  }
}

/** What matters about the ISS at one instant. */
export interface PassSample {
  /** Degrees above the horizon. */
  elevation: number
  /** Degrees from north through east. */
  azimuth: number
  sunlit: boolean
  /** Sun low enough at the observer for the ISS to stand out. */
  observerDark: boolean
}

/**
 * Visible passes between `from` and `to`, scanning every `step` ms. Pure:
 * the sky comes from `sample`, so tests can feed a fake one.
 */
export function findPasses(sample: (t: Date) => PassSample, from: Date, to: Date, step = 10_000): IssPass[] {
  const passes: IssPass[] = []
  let current: IssPass | null = null
  let last: { time: Date; azimuth: number } | null = null
  for (let ms = from.getTime(); ms <= to.getTime(); ms += step) {
    const t = new Date(ms)
    const s = sample(t)
    const visible = s.elevation >= MIN_ELEVATION && s.sunlit && s.observerDark
    if (visible) {
      if (!current) {
        current = { start: t, startAzimuth: s.azimuth, end: t, endAzimuth: s.azimuth, peak: { time: t, altitude: s.elevation, azimuth: s.azimuth } }
      }
      if (s.elevation > current.peak.altitude) current.peak = { time: t, altitude: s.elevation, azimuth: s.azimuth }
      last = { time: t, azimuth: s.azimuth }
    } else if (current && last) {
      passes.push({ ...current, end: last.time, endAzimuth: last.azimuth })
      current = null
    }
  }
  if (current && last) passes.push({ ...current, end: last.time, endAzimuth: last.azimuth })
  return passes
}

const EARTH_RADIUS_KM = 6378.137

type Vec = { x: number; y: number; z: number }

/**
 * Cylindrical shadow: the satellite is dark when it is on the night side and
 * within one Earth radius of the Earth–Sun axis. Good to a few seconds at ISS height.
 */
export function inEarthShadow(sat: Vec, sunDir: Vec): boolean {
  const len = Math.hypot(sunDir.x, sunDir.y, sunDir.z)
  const u = { x: sunDir.x / len, y: sunDir.y / len, z: sunDir.z / len }
  const along = sat.x * u.x + sat.y * u.y + sat.z * u.z
  if (along >= 0) return false
  const perp = Math.hypot(sat.x - along * u.x, sat.y - along * u.y, sat.z - along * u.z)
  return perp < EARTH_RADIUS_KM
}

function issSampler(satrec: SatRec, location: Location) {
  const observerGd = {
    latitude: degreesToRadians(location.latitude),
    longitude: degreesToRadians(location.longitude),
    height: (location.elevation || 0) / 1000,
  }
  const obs = observerFor(location)
  return (t: Date): PassSample => {
    const pv = propagate(satrec, t)
    const position = pv && typeof pv.position === 'object' ? pv.position : null
    if (!position) return { elevation: -90, azimuth: 0, sunlit: false, observerDark: false }
    const look = ecfToLookAngles(observerGd, eciToEcf(position, gstime(t)))
    const elevation = look.elevation * RAD
    // Only pay for the Sun checks when the ISS is actually up.
    if (elevation < MIN_ELEVATION) return { elevation, azimuth: look.azimuth * RAD, sunlit: false, observerDark: false }
    // Sun direction in J2000; the ISS frame (TEME) differs by well under a degree, which is fine for shadow.
    const sunlit = !inEarthShadow(position, GeoVector(Body.Sun, t, true))
    const sunEq = Equator(Body.Sun, t, obs, true, true)
    const observerDark = Horizon(t, obs, sunEq.ra, sunEq.dec, 'normal').altitude < SUN_DARK_ENOUGH
    return { elevation, azimuth: look.azimuth * RAD, sunlit, observerDark }
  }
}

/** Visible passes during the night, or else the next one within `lookAheadDays`. */
export function getIssInfo(tle: Tle, location: Location, night: NightWindow, lookAheadDays = 7): IssInfo {
  const satrec = twoline2satrec(tle.line1, tle.line2)
  const sample = issSampler(satrec, location)
  const from = night.sunset ?? night.darkStart
  const to = night.sunrise ?? night.darkEnd
  const tonight = findPasses(sample, from, to)
  if (tonight.length) return { tonight, next: null }
  const later = findPasses(sample, to, new Date(to.getTime() + lookAheadDays * 86_400_000), 20_000)
  return { tonight, next: later[0] ?? null }
}
