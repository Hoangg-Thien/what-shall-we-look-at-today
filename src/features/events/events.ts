/**
 * Upcoming sky events for a location: new/full moons, eclipses, close planet
 * pairs and meteor showers. Pure functions over astronomy-engine.
 */
import {
  AngleBetween,
  AngleFromSun,
  Body,
  Elongation,
  EclipseKind,
  Equator,
  GeoVector,
  Horizon,
  NextLunarEclipse,
  SearchLocalSolarEclipse,
  SearchLunarEclipse,
  SearchMoonPhase,
} from 'astronomy-engine'
import { getMeteorShowerEvents } from './meteors'
import { PLANETS, observerFor } from '@/features/sky/sky'
import { localDateString } from '@/lib/time'
import type {
  ConjunctionEvent,
  LunarEclipseEvent,
  Location,
  MoonPhaseEvent,
  PlanetId,
  SkyEvent,
  SolarEclipseEvent,
} from '@/lib/types'

const DAY = 86_400_000

/** Pairs closer than this many degrees count as a conjunction. */
export const CONJUNCTION_MAX_SEPARATION = 3
/** Skip pairs closer than this to the Sun: lost in twilight glare. */
const MIN_SUN_DISTANCE = 15
/** Showers keep producing meteors for a day or two after the peak. */
const SHOWER_GRACE_DAYS = 2

function moonPhases(location: Location, from: Date, to: Date): MoonPhaseEvent[] {
  const out: MoonPhaseEvent[] = []
  const kinds = [
    { lon: 0, kind: 'new-moon', title: 'Trăng non', description: 'Đêm không trăng: trời tối nhất để ngắm sao, Ngân Hà và thiên hà.' },
    { lon: 180, kind: 'full-moon', title: 'Trăng tròn', description: 'Mặt Trăng sáng suốt đêm, đẹp để ngắm trăng nhưng che mất sao mờ.' },
  ] as const
  for (const k of kinds) {
    let cursor = from
    for (;;) {
      const t = SearchMoonPhase(k.lon, cursor, 40)
      if (!t || t.date > to) break
      out.push({
        id: `${k.kind}-${localDateString(t.date, location.timezone)}`,
        kind: k.kind,
        time: t.date,
        title: k.title,
        description: k.description,
      })
      cursor = new Date(t.date.getTime() + DAY)
    }
  }
  return out
}

const LUNAR_TITLES = {
  penumbral: 'Nguyệt thực nửa tối',
  partial: 'Nguyệt thực một phần',
  total: 'Nguyệt thực toàn phần',
} as const

function lunarEclipses(location: Location, from: Date, to: Date): LunarEclipseEvent[] {
  const obs = observerFor(location)
  const out: LunarEclipseEvent[] = []
  for (let e = SearchLunarEclipse(from); e.peak.date <= to; e = NextLunarEclipse(e.peak)) {
    const time = e.peak.date
    const eq = Equator(Body.Moon, time, obs, true, true)
    const visibleHere = Horizon(time, obs, eq.ra, eq.dec, 'normal').altitude > 0
    const eclipseType = e.kind as LunarEclipseEvent['eclipseType']
    out.push({
      id: `lunar-eclipse-${time.toISOString().slice(0, 10)}`,
      kind: 'lunar-eclipse',
      time,
      title: LUNAR_TITLES[eclipseType],
      description: visibleHere
        ? 'Mặt Trăng ở trên đường chân trời lúc cực đại: nhìn thấy được từ chỗ bạn.'
        : 'Lúc cực đại Mặt Trăng ở dưới đường chân trời chỗ bạn, không thấy được.',
      eclipseType,
      visibleHere,
    })
  }
  return out
}

const SOLAR_TITLES = {
  partial: 'Nhật thực một phần',
  annular: 'Nhật thực hình khuyên',
  total: 'Nhật thực toàn phần',
} as const

function solarEclipses(location: Location, from: Date, to: Date): SolarEclipseEvent[] {
  const e = SearchLocalSolarEclipse(from, observerFor(location))
  const time = e.peak.time.date
  if (time > to || e.kind === EclipseKind.Penumbral) return []
  const eclipseType = e.kind as SolarEclipseEvent['eclipseType']
  return [
    {
      id: `solar-eclipse-${time.toISOString().slice(0, 10)}`,
      kind: 'solar-eclipse',
      time,
      title: SOLAR_TITLES[eclipseType],
      description: `Mặt Trời bị che ${Math.round(e.obscuration * 100)}% lúc cực đại. Chỉ nhìn qua kính lọc chuyên dụng.`,
      eclipseType,
      obscuration: e.obscuration,
    },
  ]
}

function separation(a: Body, b: Body, t: Date): number {
  return AngleBetween(GeoVector(a, t, true), GeoVector(b, t, true))
}

/** Golden-section search for the closest approach in [lo, hi] (ms). */
function closestApproach(a: Body, b: Body, lo: number, hi: number): number {
  const g = (Math.sqrt(5) - 1) / 2
  let x1 = hi - g * (hi - lo)
  let x2 = lo + g * (hi - lo)
  let f1 = separation(a, b, new Date(x1))
  let f2 = separation(a, b, new Date(x2))
  while (hi - lo > 60_000) {
    if (f1 < f2) {
      hi = x2
      x2 = x1
      f2 = f1
      x1 = hi - g * (hi - lo)
      f1 = separation(a, b, new Date(x1))
    } else {
      lo = x1
      x1 = x2
      f1 = f2
      x2 = lo + g * (hi - lo)
      f2 = separation(a, b, new Date(x2))
    }
  }
  return (lo + hi) / 2
}

function whenToLook(body: Body, t: Date): string {
  const el = Elongation(body, t)
  if (el.elongation > 110) return 'Thấy được phần lớn đêm.'
  return el.visibility === 'morning' ? 'Nhìn về hướng Đông trước bình minh.' : 'Nhìn về hướng Tây sau hoàng hôn.'
}

function conjunctions(location: Location, from: Date, to: Date): ConjunctionEvent[] {
  const out: ConjunctionEvent[] = []
  const step = 6 * 3_600_000
  const names = Object.fromEntries(PLANETS.map((p) => [p.id, p.name])) as Record<PlanetId, string>
  for (let i = 0; i < PLANETS.length; i++) {
    for (let j = i + 1; j < PLANETS.length; j++) {
      const ids: [PlanetId, PlanetId] = [PLANETS[i].id, PLANETS[j].id]
      const [a, b] = [Body[ids[0]], Body[ids[1]]]
      let prev = separation(a, b, new Date(from.getTime() - step))
      let cur = separation(a, b, from)
      for (let ms = from.getTime(); ms <= to.getTime(); ms += step) {
        const next = separation(a, b, new Date(ms + step))
        if (cur <= prev && cur < next && cur < CONJUNCTION_MAX_SEPARATION + 0.5) {
          const tMs = closestApproach(a, b, ms - step, ms + step)
          const time = new Date(tMs)
          const sep = separation(a, b, time)
          const awayFromSun = AngleFromSun(a, time) >= MIN_SUN_DISTANCE && AngleFromSun(b, time) >= MIN_SUN_DISTANCE
          if (sep < CONJUNCTION_MAX_SEPARATION && awayFromSun && time >= from && time <= to) {
            out.push({
              id: `conjunction-${ids.join('-')}-${localDateString(time, location.timezone)}`,
              kind: 'conjunction',
              time,
              title: `${names[ids[0]]} gần ${names[ids[1]]}`,
              description: `Hai hành tinh chỉ cách nhau ${sep.toFixed(1)}°. ${whenToLook(a, time)}`,
              bodies: ids,
              separation: sep,
            })
          }
        }
        prev = cur
        cur = next
      }
    }
  }
  return out
}

/**
 * Events from `from` to `from + days`, sorted by time. Meteor showers that
 * peaked up to two days before `from` are included because they are still active.
 */
export function getUpcomingEvents(location: Location, from: Date, days = 60): SkyEvent[] {
  const to = new Date(from.getTime() + days * DAY)
  const events: SkyEvent[] = [
    ...moonPhases(location, from, to),
    ...lunarEclipses(location, from, to),
    ...solarEclipses(location, from, to),
    ...conjunctions(location, from, to),
    ...getMeteorShowerEvents(new Date(from.getTime() - SHOWER_GRACE_DAYS * DAY), to),
  ]
  return events.sort((a, b) => a.time.getTime() - b.time.getTime())
}
