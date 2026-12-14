/**
 * Tonight's sky: the dark window, the naked-eye planets and the Moon.
 * Pure functions over astronomy-engine; no React, no I/O.
 */
import {
  Body,
  Constellation,
  Equator,
  Horizon,
  Illumination,
  MoonPhase,
  Observer,
  SearchAltitude,
  SearchRiseSet,
  type AstroTime,
} from 'astronomy-engine'
import { addDays, zonedTimeToUtc } from '@/lib/time'
import {
  MIN_VISIBLE_ALTITUDE,
  type Location,
  type MoonInfo,
  type MoonPhaseName,
  type NightWindow,
  type PlanetId,
  type PlanetVisibility,
  type PlanetWhen,
  type SkyPosition,
} from '@/lib/types'

/** Sun altitude at astronomical dusk and dawn. */
const ASTRONOMICAL_TWILIGHT = -18
/** Sun altitude at civil dusk and dawn: from here on bright planets show. */
const CIVIL_TWILIGHT = -6

export const PLANETS: { id: PlanetId; name: string }[] = [
  { id: 'Mercury', name: 'Sao Thủy' },
  { id: 'Venus', name: 'Sao Kim' },
  { id: 'Mars', name: 'Sao Hỏa' },
  { id: 'Jupiter', name: 'Sao Mộc' },
  { id: 'Saturn', name: 'Sao Thổ' },
]

export function observerFor(location: Location): Observer {
  return new Observer(location.latitude, location.longitude, location.elevation || 0)
}

const toDate = (t: AstroTime | null): Date | null => (t ? t.date : null)

/** The instant at local noon of `date` at the location — the start of "tonight". */
function localNoon(location: Location, date: string): Date {
  return zonedTimeToUtc(date, 12, location.timezone)
}

/**
 * The night beginning on the evening of `date` (YYYY-MM-DD, location's zone).
 * Searches start at local noon so the evening's events are always found.
 */
export function getNightWindow(location: Location, date: string): NightWindow {
  const obs = observerFor(location)
  const noon = localNoon(location, date)

  const sunset = toDate(SearchRiseSet(Body.Sun, obs, -1, noon, 1))
  const sunrise = toDate(SearchRiseSet(Body.Sun, obs, +1, sunset ?? noon, 1))

  const dusk = toDate(SearchAltitude(Body.Sun, obs, -1, noon, 1, ASTRONOMICAL_TWILIGHT))
  const dawn = dusk ? toDate(SearchAltitude(Body.Sun, obs, +1, dusk, 1, ASTRONOMICAL_TWILIGHT)) : null

  if (dusk && dawn) {
    return { date, sunset, sunrise, darkStart: dusk, darkEnd: dawn, isAstronomicallyDark: true }
  }

  // No full darkness tonight: use the Sun-down period, or a nominal 22:00–04:00.
  const nextDate = addDays(date, 1)
  const darkStart = sunset ?? zonedTimeToUtc(date, 22, location.timezone)
  const darkEnd =
    sunset && sunrise && sunrise > sunset ? sunrise : zonedTimeToUtc(nextDate, 4, location.timezone)
  return { date, sunset, sunrise, darkStart, darkEnd, isAstronomicallyDark: false }
}

export function positionAt(body: Body, time: Date, obs: Observer): SkyPosition {
  const eq = Equator(body, time, obs, true, true)
  const hor = Horizon(time, obs, eq.ra, eq.dec, 'normal')
  return { time, altitude: hor.altitude, azimuth: hor.azimuth }
}

/** Highest point of `body` between `start` and `end`: 10-minute scan, then 1-minute refinement. */
export function peakBetween(body: Body, obs: Observer, start: Date, end: Date): SkyPosition {
  const startMs = start.getTime()
  const endMs = end.getTime()
  const coarse = 10 * 60_000
  let best = positionAt(body, start, obs)
  for (let ms = startMs + coarse; ms < endMs + coarse; ms += coarse) {
    const p = positionAt(body, new Date(Math.min(ms, endMs)), obs)
    if (p.altitude > best.altitude) best = p
  }
  const centre = best.time.getTime()
  for (let ms = Math.max(startMs, centre - coarse); ms <= Math.min(endMs, centre + coarse); ms += 60_000) {
    const p = positionAt(body, new Date(ms), obs)
    if (p.altitude > best.altitude) best = p
  }
  return best
}

/**
 * Rise and set bracketing the body's pass across the sky that matters tonight:
 * if it is up at dusk, the rise before dusk and the set after it; otherwise the
 * next rise after dusk and the set that follows. Null when none within a day.
 */
export function riseSetAround(body: Body, obs: Observer, night: NightWindow): { rise: Date | null; set: Date | null } {
  const dusk = night.darkStart
  const upAtDusk = positionAt(body, dusk, obs).altitude > 0
  if (upAtDusk) {
    return {
      rise: toDate(SearchRiseSet(body, obs, +1, dusk, -1)),
      set: toDate(SearchRiseSet(body, obs, -1, dusk, 1)),
    }
  }
  const rise = SearchRiseSet(body, obs, +1, dusk, 1)
  return { rise: toDate(rise), set: rise ? toDate(SearchRiseSet(body, obs, -1, rise, 1)) : null }
}

/** Evening (civil dusk → dark) and morning (dark → civil dawn) twilight, when the night has them. */
function twilightWindows(obs: Observer, night: NightWindow) {
  if (!night.isAstronomicallyDark) return { evening: null, morning: null }
  const civilDusk = toDate(SearchAltitude(Body.Sun, obs, -1, new Date(night.darkStart.getTime() - 3 * 3_600_000), 1, CIVIL_TWILIGHT))
  const civilDawn = toDate(SearchAltitude(Body.Sun, obs, +1, night.darkEnd, 1, CIVIL_TWILIGHT))
  return {
    evening: civilDusk && civilDusk < night.darkStart ? { start: civilDusk, end: night.darkStart } : null,
    morning: civilDawn && civilDawn > night.darkEnd ? { start: night.darkEnd, end: civilDawn } : null,
  }
}

/**
 * The five naked-eye planets for the night: visible ones first (brightest
 * first), then the rest by how high they get. A planet too low in full
 * darkness still counts if it is high enough in the evening or morning twilight.
 */
export function getPlanetsTonight(location: Location, night: NightWindow): PlanetVisibility[] {
  const obs = observerFor(location)
  const twilight = twilightWindows(obs, night)
  const planets = PLANETS.map(({ id, name }): PlanetVisibility => {
    const body = Body[id]
    const darkPeak = peakBetween(body, obs, night.darkStart, night.darkEnd)
    let peak = darkPeak
    let when: PlanetWhen | null = null
    if (darkPeak.altitude >= MIN_VISIBLE_ALTITUDE) {
      when = 'night'
    } else {
      const candidates: { when: PlanetWhen; peak: SkyPosition }[] = []
      if (twilight.evening) candidates.push({ when: 'evening-twilight', peak: peakBetween(body, obs, twilight.evening.start, twilight.evening.end) })
      if (twilight.morning) candidates.push({ when: 'morning-twilight', peak: peakBetween(body, obs, twilight.morning.start, twilight.morning.end) })
      const best = candidates.sort((a, b) => b.peak.altitude - a.peak.altitude)[0]
      if (best && best.peak.altitude >= MIN_VISIBLE_ALTITUDE) {
        peak = best.peak
        when = best.when
      }
    }
    const j2000 = Equator(body, peak.time, obs, false, true)
    return {
      id,
      name,
      ...riseSetAround(body, obs, night),
      peak,
      magnitude: Illumination(body, peak.time).mag,
      constellation: Constellation(j2000.ra, j2000.dec).name,
      when,
      visible: when !== null,
    }
  })
  return planets.sort((a, b) => {
    if (a.visible !== b.visible) return a.visible ? -1 : 1
    return a.visible ? a.magnitude - b.magnitude : b.peak.altitude - a.peak.altitude
  })
}

const PHASE_NAMES: Record<MoonPhaseName, string> = {
  new: 'Trăng non',
  'waxing-crescent': 'Trăng lưỡi liềm đầu tháng',
  'first-quarter': 'Trăng thượng huyền',
  'waxing-gibbous': 'Trăng gần tròn',
  full: 'Trăng tròn',
  'waning-gibbous': 'Trăng khuyết cuối tháng',
  'last-quarter': 'Trăng hạ huyền',
  'waning-crescent': 'Trăng lưỡi liềm cuối tháng',
}

/**
 * Phase from the Moon–Sun longitude difference. The four principal phases get
 * ±12° (about a day either side); the rest is the in-between phases.
 */
export function moonPhaseFromAngle(angle: number): MoonPhaseName {
  const a = ((angle % 360) + 360) % 360
  const near = (target: number) => Math.abs(((a - target + 540) % 360) - 180) <= 12
  if (near(0)) return 'new'
  if (near(90)) return 'first-quarter'
  if (near(180)) return 'full'
  if (near(270)) return 'last-quarter'
  if (a < 90) return 'waxing-crescent'
  if (a < 180) return 'waxing-gibbous'
  if (a < 270) return 'waning-gibbous'
  return 'waning-crescent'
}

export function moonPhaseName(phase: MoonPhaseName): string {
  return PHASE_NAMES[phase]
}

/** The Moon for the night; phase and illumination are taken at the middle of the dark window. */
export function getMoonInfo(location: Location, night: NightWindow): MoonInfo {
  const obs = observerFor(location)
  const mid = new Date((night.darkStart.getTime() + night.darkEnd.getTime()) / 2)
  const phaseAngle = MoonPhase(mid)
  const phase = moonPhaseFromAngle(phaseAngle)
  return {
    phaseAngle,
    phase,
    phaseName: PHASE_NAMES[phase],
    illumination: Illumination(Body.Moon, mid).phase_fraction,
    ...riseSetAround(Body.Moon, obs, night),
    peak: peakBetween(Body.Moon, obs, night.darkStart, night.darkEnd),
  }
}
