/**
 * When the Milky Way's bright core (the galactic centre in Sagittarius) is
 * up during full darkness, and when the Moon leaves it alone.
 */
import { Body, Horizon, Illumination, type Observer } from 'astronomy-engine'
import { getNightWindow, observerFor, positionAt } from './sky'
import { isGood } from '@/features/weather/openMeteo'
import { addDays } from '@/lib/time'
import { BRIGHT_MOON, MIN_VISIBLE_ALTITUDE, type CloudHour, type Location, type MilkyWayInfo, type NightWindow, type SkyPosition } from '@/lib/types'

/** Galactic centre, J2000 (Sgr A*). Precession since 2000 moves it < 0.4°, below what matters here. */
const CORE = { ra: 17.7611, dec: -29.0078 }
const STEP = 5 * 60_000

function coreAt(time: Date, obs: Observer): SkyPosition {
  const h = Horizon(time, obs, CORE.ra, CORE.dec, 'normal')
  return { time, altitude: h.altitude, azimuth: h.azimuth }
}

/** Longest run of consecutive samples passing `ok`, as a time range (end = last passing sample). */
function longestRun(samples: Date[], ok: (i: number) => boolean): { start: Date; end: Date } | null {
  let best: [number, number] | null = null
  let i = 0
  while (i < samples.length) {
    if (!ok(i)) {
      i++
      continue
    }
    let j = i
    while (j + 1 < samples.length && ok(j + 1)) j++
    if (!best || j - i > best[1] - best[0]) best = [i, j]
    i = j + 1
  }
  return best && best[1] > best[0] ? { start: samples[best[0]], end: samples[best[1]] } : null
}

function samplesOf(night: NightWindow, step: number): Date[] {
  const out: Date[] = []
  for (let ms = night.darkStart.getTime(); ms <= night.darkEnd.getTime(); ms += step) out.push(new Date(ms))
  return out
}

function coreWindow(obs: Observer, night: NightWindow, step: number) {
  const times = samplesOf(night, step)
  const core = times.map((t) => coreAt(t, obs))
  const peak = core.reduce((a, b) => (b.altitude > a.altitude ? b : a))
  return { times, core, peak, window: longestRun(times, (i) => core[i].altitude >= MIN_VISIBLE_ALTITUDE) }
}

/** The first night after `date` (within a year) when the core rises high enough in the dark. */
function nextVisible(location: Location, date: string): string | null {
  const obs = observerFor(location)
  const visible = (d: string) => coreWindow(obs, getNightWindow(location, d), 15 * 60_000).window !== null
  // Coarse 3-day steps, then walk back to the first visible night.
  for (let k = 3; k <= 366; k += 3) {
    if (!visible(addDays(date, k))) continue
    let first = k
    while (first - 1 > 0 && visible(addDays(date, first - 1))) first--
    return addDays(date, first)
  }
  return null
}

export function getMilkyWay(location: Location, night: NightWindow, hours: CloudHour[] = []): MilkyWayInfo {
  const obs = observerFor(location)
  const { times, core, peak, window } = coreWindow(obs, night, STEP)
  if (!window) return { window: null, peak, moonFree: null, nextVisibleDate: nextVisible(location, night.date) }

  const inWindow = (t: Date) => t >= window.start && t <= window.end
  const moonDark = times.map((t) => {
    if (!inWindow(t)) return false
    const moonUp = positionAt(Body.Moon, t, obs).altitude > 0
    return !moonUp || Illumination(Body.Moon, t).phase_fraction < BRIGHT_MOON
  })
  // Check every moon-free stretch, including shorter ones outside the night's best weather.
  const available = hours.filter((h) => +h.time < +window.end && +h.time + 3_600_000 > +window.start)
  const clear = available.filter(isGood)
  const run = longestRun(times, (i) => night.isAstronomicallyDark && moonDark[i] &&
    clear.some((h) => times[i] >= h.time && +times[i] < +h.time + 3_600_000))
  const photo = run ? {
    ...run,
    peak: core.filter((p) => p.time >= run.start && p.time <= run.end)
      .reduce((a, b) => b.altitude > a.altitude ? b : a),
  } : null
  return {
    window, peak, moonFree: longestRun(times, (i) => moonDark[i]), nextVisibleDate: null,
    photo: available.length && night.isAstronomicallyDark ? photo : undefined,
  }
}
