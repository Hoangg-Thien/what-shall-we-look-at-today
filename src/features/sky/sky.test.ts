import { Body, SearchMaxElongation } from 'astronomy-engine'
import { getMoonInfo, getNightWindow, getPlanetsTonight } from './sky'
import { localDateString } from '@/lib/time'
import type { Location } from '@/lib/types'
import { MIN_VISIBLE_ALTITUDE } from '@/lib/types'

const hcmc: Location = {
  name: 'TP. Hồ Chí Minh',
  latitude: 10.7769,
  longitude: 106.7009,
  elevation: 0,
  timezone: 'Asia/Ho_Chi_Minh',
  source: 'preset',
}

const TWO_MIN = 2 * 60_000

/** Expect `actual` within ±2 minutes of `iso`. Reference values: timeanddate.com, HCMC. */
function expectNear(actual: Date | null, iso: string, tolerance = TWO_MIN) {
  expect(actual).not.toBeNull()
  expect(Math.abs(actual!.getTime() - new Date(iso).getTime())).toBeLessThanOrEqual(tolerance)
}

describe('getNightWindow', () => {
  const night = getNightWindow(hcmc, '2026-12-14')

  it('keeps the requested local date', () => {
    expect(night.date).toBe('2026-12-14')
  })

  it('matches HCMC sunset 17:32 and next sunrise 06:03 (UTC+7)', () => {
    expectNear(night.sunset, '2026-12-14T17:32:00+07:00')
    expectNear(night.sunrise, '2026-12-15T06:03:00+07:00')
  })

  it('runs from astronomical dusk 18:48 to dawn 04:47 (UTC+7)', () => {
    expect(night.isAstronomicallyDark).toBe(true)
    expectNear(night.darkStart, '2026-12-14T18:48:00+07:00')
    expectNear(night.darkEnd, '2026-12-15T04:47:00+07:00')
  })

  it('falls back when the Sun never reaches −18° (Tromsø, midsummer)', () => {
    const tromso: Location = { ...hcmc, name: 'Tromsø', latitude: 69.65, longitude: 18.96, timezone: 'Europe/Oslo' }
    const n = getNightWindow(tromso, '2026-06-21')
    expect(n.isAstronomicallyDark).toBe(false)
    expect(n.sunset).toBeNull()
    expect(n.darkEnd.getTime()).toBeGreaterThan(n.darkStart.getTime())
  })

  it('falls back to sunset–sunrise when there is twilight but no full darkness (Oslo, midsummer)', () => {
    const oslo: Location = { ...hcmc, name: 'Oslo', latitude: 59.91, longitude: 10.75, timezone: 'Europe/Oslo' }
    const n = getNightWindow(oslo, '2026-06-21')
    expect(n.isAstronomicallyDark).toBe(false)
    expect(n.darkStart).toEqual(n.sunset)
    expect(n.darkEnd).toEqual(n.sunrise)
  })
})

describe('getMoonInfo', () => {
  const night = getNightWindow(hcmc, '2026-12-14')
  const moon = getMoonInfo(hcmc, night)

  it('is a waxing crescent about 22–24% lit (new moon was 9 Dec)', () => {
    expect(moon.phase).toBe('waxing-crescent')
    expect(moon.phaseName).toBe('Trăng lưỡi liềm đầu tháng')
    expect(moon.illumination).toBeGreaterThan(0.18)
    expect(moon.illumination).toBeLessThan(0.28)
    expect(moon.phaseAngle).toBeGreaterThan(45)
    expect(moon.phaseAngle).toBeLessThan(90)
  })

  it('matches moonrise 09:54 and moonset 21:50 (UTC+7)', () => {
    expectNear(moon.rise, '2026-12-14T09:54:00+07:00')
    expectNear(moon.set, '2026-12-14T21:50:00+07:00')
  })

  it('reports its highest point inside the dark window', () => {
    expect(moon.peak.time.getTime()).toBeGreaterThanOrEqual(night.darkStart.getTime())
    expect(moon.peak.time.getTime()).toBeLessThanOrEqual(night.darkEnd.getTime())
    // It sets at 21:50, so the highest dark point is at dusk, west-ish.
    expect(Math.abs(moon.peak.time.getTime() - night.darkStart.getTime())).toBeLessThan(15 * 60_000)
    expect(moon.peak.azimuth).toBeGreaterThan(180)
  })

  it('names the full moon on 24 Dec 2026', () => {
    const full = getMoonInfo(hcmc, getNightWindow(hcmc, '2026-12-23'))
    expect(full.illumination).toBeGreaterThan(0.95)
    expect(full.phase).toBe('full')
    expect(full.phaseName).toBe('Trăng tròn')
  })
})

describe('getPlanetsTonight', () => {
  const night = getNightWindow(hcmc, '2026-12-14')
  const planets = getPlanetsTonight(hcmc, night)

  it('returns the five naked-eye planets with Vietnamese names', () => {
    expect(planets.map((p) => p.id).sort()).toEqual(['Jupiter', 'Mars', 'Mercury', 'Saturn', 'Venus'])
    const names = Object.fromEntries(planets.map((p) => [p.id, p.name]))
    expect(names).toEqual({
      Mercury: 'Sao Thủy',
      Venus: 'Sao Kim',
      Mars: 'Sao Hỏa',
      Jupiter: 'Sao Mộc',
      Saturn: 'Sao Thổ',
    })
  })

  it('puts every night-visible peak inside the dark window and derives visibility from it', () => {
    for (const p of planets.filter((x) => x.when === 'night' || x.when === null)) {
      expect(p.peak.time.getTime()).toBeGreaterThanOrEqual(night.darkStart.getTime())
      expect(p.peak.time.getTime()).toBeLessThanOrEqual(night.darkEnd.getTime())
      if (p.when === 'night') expect(p.peak.altitude).toBeGreaterThanOrEqual(MIN_VISIBLE_ALTITUDE)
      expect(p.visible).toBe(p.when !== null)
      expect(p.peak.azimuth).toBeGreaterThanOrEqual(0)
      expect(p.peak.azimuth).toBeLessThan(360)
      expect(p.constellation).toMatch(/^[A-Z][a-z]+/)
    }
  })

  it('sorts visible planets first, brightest first', () => {
    const firstHidden = planets.findIndex((p) => !p.visible)
    if (firstHidden >= 0) expect(planets.slice(firstHidden).every((p) => !p.visible)).toBe(true)
    const visible = planets.filter((p) => p.visible)
    for (let i = 1; i < visible.length; i++) expect(visible[i].magnitude).toBeGreaterThanOrEqual(visible[i - 1].magnitude)
  })

  it('gives realistic magnitudes', () => {
    const venus = planets.find((p) => p.id === 'Venus')!
    const jupiter = planets.find((p) => p.id === 'Jupiter')!
    expect(venus.magnitude).toBeLessThan(-3.5)
    expect(jupiter.magnitude).toBeLessThan(-1.8)
  })
})

describe('twilight planets', () => {
  // Mercury is only ever seen in twilight. Find its next evening apparition
  // (greatest eastern elongation) and its next morning one.
  function nextElongation(visibility: 'evening' | 'morning', from: Date) {
    let t = from
    for (;;) {
      const e = SearchMaxElongation(Body.Mercury, t)
      if (e.visibility === visibility) return e.time.date
      t = new Date(e.time.date.getTime() + 86_400_000)
    }
  }

  it('shows Mercury in the evening twilight around greatest eastern elongation', () => {
    const t = nextElongation('evening', new Date('2026-01-01T00:00:00Z'))
    const night = getNightWindow(hcmc, localDateString(t, hcmc.timezone))
    const mercury = getPlanetsTonight(hcmc, night).find((p) => p.id === 'Mercury')!
    expect(mercury.when).toBe('evening-twilight')
    expect(mercury.visible).toBe(true)
    expect(mercury.peak.altitude).toBeGreaterThanOrEqual(MIN_VISIBLE_ALTITUDE)
    // Between sunset and full darkness, low in the west.
    expect(mercury.peak.time.getTime()).toBeGreaterThan(night.sunset!.getTime())
    expect(mercury.peak.time.getTime()).toBeLessThanOrEqual(night.darkStart.getTime())
    expect(mercury.peak.azimuth).toBeGreaterThan(220)
    expect(mercury.peak.azimuth).toBeLessThan(320)
  })

  it('shows Mercury in the morning twilight around greatest western elongation', () => {
    const t = nextElongation('morning', new Date('2026-01-01T00:00:00Z'))
    // The morning belongs to the night that started the evening before.
    const evening = localDateString(new Date(t.getTime() - 86_400_000), hcmc.timezone)
    const night = getNightWindow(hcmc, evening)
    const mercury = getPlanetsTonight(hcmc, night).find((p) => p.id === 'Mercury')!
    expect(mercury.when).toBe('morning-twilight')
    expect(mercury.peak.time.getTime()).toBeGreaterThanOrEqual(night.darkEnd.getTime())
    expect(mercury.peak.time.getTime()).toBeLessThan(night.sunrise!.getTime())
  })

  it('reports nothing when a planet is lost in the Sun’s glare', () => {
    const night = getNightWindow(hcmc, '2026-12-14')
    const mercury = getPlanetsTonight(hcmc, night).find((p) => p.id === 'Mercury')!
    expect(mercury.when).toBeNull()
    expect(mercury.visible).toBe(false)
  })
})
