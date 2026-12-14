import { mockCloudForecast } from '@/test/mocks'
import { getMilkyWay } from './milkyWay'
import { getNightWindow } from './sky'
import { MIN_VISIBLE_ALTITUDE, type Location } from '@/lib/types'

const hcmc: Location = {
  name: 'TP. Hồ Chí Minh',
  latitude: 10.7769,
  longitude: 106.7009,
  elevation: 0,
  timezone: 'Asia/Ho_Chi_Minh',
  source: 'preset',
}

describe('getMilkyWay', () => {
  it('sees the core in July, culminating at 90° − |lat − dec| ≈ 50° due south', () => {
    const night = getNightWindow(hcmc, '2026-07-15')
    const mw = getMilkyWay(hcmc, night)
    expect(mw.window).not.toBeNull()
    expect(mw.nextVisibleDate).toBeNull()
    expect(Math.abs(mw.peak.altitude - 50.2)).toBeLessThan(0.7)
    expect(Math.abs(mw.peak.azimuth - 180)).toBeLessThan(2)
    expect(mw.window!.start.getTime()).toBeGreaterThanOrEqual(night.darkStart.getTime())
    expect(mw.window!.end.getTime()).toBeLessThanOrEqual(night.darkEnd.getTime())
  })

  it('cannot see the core in mid-December and says when it returns (Jan–Feb, before dawn)', () => {
    const mw = getMilkyWay(hcmc, getNightWindow(hcmc, '2026-12-14'))
    expect(mw.window).toBeNull()
    expect(mw.moonFree).toBeNull()
    expect(mw.nextVisibleDate! >= '2027-01-10').toBe(true)
    expect(mw.nextVisibleDate! <= '2027-02-28').toBe(true)
    // That night really does show it.
    const back = getMilkyWay(hcmc, getNightWindow(hcmc, mw.nextVisibleDate!))
    expect(back.window).not.toBeNull()
    expect(back.peak.altitude).toBeGreaterThanOrEqual(MIN_VISIBLE_ALTITUDE)
  })

  it('keeps the moon-free stretch inside the window, and shrinks or loses it near full moon', () => {
    const newMoonish = getMilkyWay(hcmc, getNightWindow(hcmc, '2026-07-14'))
    expect(newMoonish.moonFree).toEqual(newMoonish.window)

    const fullMoonish = getMilkyWay(hcmc, getNightWindow(hcmc, '2026-07-29'))
    const len = (w: { start: Date; end: Date } | null) => (w ? w.end.getTime() - w.start.getTime() : 0)
    expect(len(fullMoonish.moonFree)).toBeLessThan(len(fullMoonish.window))
    if (fullMoonish.moonFree) {
      expect(fullMoonish.moonFree.start.getTime()).toBeGreaterThanOrEqual(fullMoonish.window!.start.getTime())
      expect(fullMoonish.moonFree.end.getTime()).toBeLessThanOrEqual(fullMoonish.window!.end.getTime())
    }
  })
})

it('recommends only clear hours with the core high and no bright Moon', () => {
  const night = getNightWindow(hcmc, '2026-07-14')
  const clear = { ...mockCloudForecast.hours[3], time: new Date('2026-07-14T15:00:00Z') }
  const rainy = { ...clear, precipitationProbability: 80 }
  expect(getMilkyWay(hcmc, night).photo).toBeUndefined()
  expect(getMilkyWay(hcmc, night, [rainy]).photo).toBeNull()
  const photo = getMilkyWay(hcmc, night, [clear]).photo!
  expect(+photo.start).toBeGreaterThanOrEqual(+clear.time)
  expect(+photo.end).toBeLessThanOrEqual(+clear.time + 3_600_000)
  expect(+photo.peak.time).toBeGreaterThanOrEqual(+photo.start)
  expect(+photo.peak.time).toBeLessThanOrEqual(+photo.end)
  expect(photo.peak.altitude).toBeGreaterThanOrEqual(MIN_VISIBLE_ALTITUDE)
  const full = getNightWindow(hcmc, '2026-07-29')
  expect(getMilkyWay(hcmc, full, [{ ...clear, time: new Date('2026-07-29T15:00:00Z') }]).photo).toBeNull()
})
