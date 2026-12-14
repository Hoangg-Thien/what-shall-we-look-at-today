import { getUpcomingEvents } from './events'
import type { Location, SkyEvent } from '@/lib/types'

const hcmc: Location = {
  name: 'TP. Hồ Chí Minh',
  latitude: 10.7769,
  longitude: 106.7009,
  elevation: 0,
  timezone: 'Asia/Ho_Chi_Minh',
  source: 'preset',
}

function near(e: SkyEvent | undefined, iso: string, minutes: number) {
  expect(e).toBeDefined()
  expect(Math.abs(e!.time.getTime() - new Date(iso).getTime())).toBeLessThanOrEqual(minutes * 60_000)
}

describe('getUpcomingEvents from 14 Dec 2026, HCMC', () => {
  const from = new Date('2026-12-14T12:00:00+07:00')
  const events = getUpcomingEvents(hcmc, from)

  it('is sorted by time with unique ids, within 60 days', () => {
    for (let i = 1; i < events.length; i++) expect(events[i].time.getTime()).toBeGreaterThanOrEqual(events[i - 1].time.getTime())
    expect(new Set(events.map((e) => e.id)).size).toBe(events.length)
    const limit = from.getTime() + 60 * 86_400_000
    expect(events.every((e) => e.time.getTime() <= limit)).toBe(true)
  })

  it('still lists the Geminids, which peaked hours earlier', () => {
    expect(events.some((e) => e.kind === 'meteor-shower' && e.showerId === 'geminids')).toBe(true)
  })

  it('has the full moon of 24 Dec 08:28 and new moon of 8 Jan 03:24 (UTC+7)', () => {
    near(events.find((e) => e.kind === 'full-moon'), '2026-12-24T08:28:00+07:00', 3)
    near(events.find((e) => e.kind === 'new-moon'), '2027-01-08T03:24:00+07:00', 3)
  })

  it('only lists past events that are meteor showers', () => {
    expect(events.filter((e) => e.time < from).every((e) => e.kind === 'meteor-shower')).toBe(true)
  })
})

describe('eclipses', () => {
  it('finds the total lunar eclipse of 3 Mar 2026, visible from HCMC', () => {
    const events = getUpcomingEvents(hcmc, new Date('2026-02-15T00:00:00Z'))
    const ecl = events.find((e) => e.kind === 'lunar-eclipse')
    near(ecl, '2026-03-03T11:33:46Z', 2)
    expect(ecl).toMatchObject({ eclipseType: 'total', visibleHere: true, title: 'Nguyệt thực toàn phần' })
  })

  it('finds the partial lunar eclipse of 28 Aug 2026, below the horizon in HCMC', () => {
    const events = getUpcomingEvents(hcmc, new Date('2026-08-01T00:00:00Z'))
    const ecl = events.find((e) => e.kind === 'lunar-eclipse')
    near(ecl, '2026-08-28T04:12:53Z', 2)
    expect(ecl).toMatchObject({ eclipseType: 'partial', visibleHere: false })
  })

  it('finds the 12 Aug 2026 solar eclipse from Madrid but not from HCMC', () => {
    const madrid: Location = { ...hcmc, name: 'Madrid', latitude: 40.4168, longitude: -3.7038, timezone: 'Europe/Madrid' }
    const from = new Date('2026-08-01T00:00:00Z')
    const sol = getUpcomingEvents(madrid, from).find((e) => e.kind === 'solar-eclipse')
    expect(sol).toBeDefined()
    expect(sol!.time.toISOString().slice(0, 10)).toBe('2026-08-12')
    if (sol!.kind === 'solar-eclipse') expect(sol!.obscuration).toBeGreaterThan(0.9)
    expect(getUpcomingEvents(hcmc, from).some((e) => e.kind === 'solar-eclipse')).toBe(false)
  })
})

describe('conjunctions', () => {
  it('reports planet pairs closer than 3°, away from the Sun', () => {
    const all = [0, 60, 120, 180, 240, 300].flatMap((d) =>
      getUpcomingEvents(hcmc, new Date(Date.UTC(2026, 0, 1) + d * 86_400_000)),
    )
    const conj = all.filter((e) => e.kind === 'conjunction')
    expect(conj.length).toBeGreaterThan(0)
    for (const c of conj) {
      if (c.kind !== 'conjunction') continue
      expect(c.separation).toBeLessThan(3)
      expect(c.bodies[0]).not.toBe(c.bodies[1])
      expect(c.title).toMatch(/^Sao .+ gần Sao .+$/)
    }
  })
})
