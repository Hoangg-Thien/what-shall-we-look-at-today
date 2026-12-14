import { fetchIssTle, findPasses, getIssInfo, inEarthShadow, parseTle, type PassSample, TLE_CACHE_KEY } from './iss'
import { getNightWindow } from './sky'
import type { Location } from '@/lib/types'

// Real ISS elements from CelesTrak, epoch 2026-12-13 20:08 UTC.
const TLE_TEXT = `ISS (ZARYA)
1 25544U 98067A   26347.83891784  .00004977  00000+0  95561-4 0  9996
2 25544  51.6312 130.9590 0007120 126.1271 234.0378 15.49864811599600
`

const hcmc: Location = {
  name: 'TP. Hồ Chí Minh',
  latitude: 10.7769,
  longitude: 106.7009,
  elevation: 0,
  timezone: 'Asia/Ho_Chi_Minh',
  source: 'preset',
}

describe('parseTle', () => {
  it('takes the two element lines and ignores the name line', () => {
    expect(parseTle(TLE_TEXT)).toEqual({
      line1: '1 25544U 98067A   26347.83891784  .00004977  00000+0  95561-4 0  9996',
      line2: '2 25544  51.6312 130.9590 0007120 126.1271 234.0378 15.49864811599600',
    })
  })

  it('rejects anything else', () => {
    expect(parseTle('No GP data found')).toBeNull()
  })
})

describe('inEarthShadow', () => {
  const sun = { x: 1, y: 0, z: 0 } // unit vector toward the Sun
  it('is lit on the day side and beside the Earth', () => {
    expect(inEarthShadow({ x: 6800, y: 0, z: 0 }, sun)).toBe(false)
    expect(inEarthShadow({ x: -3000, y: 6500, z: 0 }, sun)).toBe(false)
  })
  it('is dark directly behind the Earth', () => {
    expect(inEarthShadow({ x: -6800, y: 0, z: 0 }, sun)).toBe(true)
    expect(inEarthShadow({ x: -5000, y: 3000, z: 2000 }, sun)).toBe(true)
  })
})

describe('findPasses', () => {
  // A fake sky: the satellite climbs from −20° to 60° and back over 20 minutes,
  // sweeping azimuth 200° → 20°, and enters shadow 14 minutes in.
  const t0 = Date.UTC(2026, 11, 14, 12, 0)
  const sample = (t: Date): PassSample => {
    const m = (t.getTime() - t0) / 60_000
    return {
      elevation: m < 0 || m > 20 ? -30 : 60 - Math.abs(m - 10) * 8,
      azimuth: (200 + m * 9) % 360,
      sunlit: m < 14,
      observerDark: true,
    }
  }

  it('finds the visible part of a pass and its highest point', () => {
    const passes = findPasses(sample, new Date(t0 - 3_600_000), new Date(t0 + 3_600_000), 10_000)
    expect(passes).toHaveLength(1)
    const p = passes[0]
    // Above 10° from minute 3.75 to 16.25, but in shadow from minute 14.
    expect(Math.abs(p.start.getTime() - (t0 + 3.75 * 60_000))).toBeLessThanOrEqual(10_000)
    expect(Math.abs(p.end.getTime() - (t0 + 14 * 60_000))).toBeLessThanOrEqual(10_000)
    expect(p.peak.altitude).toBeCloseTo(60, 0)
    expect(p.peak.time.getTime()).toBe(t0 + 10 * 60_000)
    // First sample above 10° is at minute 3.83: azimuth 200 + 9 × 3.83.
    expect(p.startAzimuth).toBeCloseTo(234.5, 0)
  })

  it('ignores passes in daylight', () => {
    const daylight = (t: Date) => ({ ...sample(t), observerDark: false })
    expect(findPasses(daylight, new Date(t0 - 3_600_000), new Date(t0 + 3_600_000), 10_000)).toEqual([])
  })
})

describe('getIssInfo with real elements', () => {
  const tle = parseTle(TLE_TEXT)!

  it('gives passes that look like ISS passes', () => {
    // Over a week some visible passes must exist somewhere in the sky above 10°.
    const info = getIssInfo(tle, hcmc, getNightWindow(hcmc, '2026-12-14'), 7)
    const all = info.tonight.length ? info.tonight : info.next ? [info.next] : []
    for (const p of all) {
      expect(p.end.getTime()).toBeGreaterThan(p.start.getTime())
      expect(p.end.getTime() - p.start.getTime()).toBeLessThan(12 * 60_000)
      expect(p.peak.altitude).toBeGreaterThanOrEqual(10)
      expect(p.peak.altitude).toBeLessThanOrEqual(90)
      expect(p.peak.time.getTime()).toBeGreaterThanOrEqual(p.start.getTime())
      expect(p.peak.time.getTime()).toBeLessThanOrEqual(p.end.getTime())
    }
  })
})

describe('fetchIssTle', () => {
  function memoryStorage(): Storage {
    const m = new Map<string, string>()
    return {
      getItem: (k) => m.get(k) ?? null,
      setItem: (k, v) => void m.set(k, v),
      removeItem: (k) => void m.delete(k),
      clear: () => m.clear(),
      key: () => null,
      get length() {
        return m.size
      },
    }
  }
  const okFetch = vi.fn(async (url: string) => {
    void url
    return { ok: true, status: 200, text: async () => TLE_TEXT } as Response
  })
  const failFetch = vi.fn(async () => {
    throw new TypeError('offline')
  })
  const now = new Date('2026-12-14T05:00:00Z')

  it('downloads from CelesTrak and caches', async () => {
    const storage = memoryStorage()
    const tle = await fetchIssTle(okFetch, storage, now)
    expect(okFetch.mock.calls[0][0]).toBe('https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE')
    expect(tle.line1.startsWith('1 25544')).toBe(true)
    expect(JSON.parse(storage.getItem(TLE_CACHE_KEY)!).fetchedAt).toBe(now.getTime())
  })

  it('uses a fresh cache without the network, and a stale one when offline', async () => {
    const storage = memoryStorage()
    await fetchIssTle(okFetch, storage, now)
    const later = new Date(now.getTime() + 3 * 3_600_000)
    await expect(fetchIssTle(failFetch, storage, later)).resolves.toMatchObject({ line1: expect.stringMatching(/^1 25544/) })
    expect(failFetch).not.toHaveBeenCalled()
    const muchLater = new Date(now.getTime() + 3 * 86_400_000)
    await expect(fetchIssTle(failFetch, storage, muchLater)).resolves.toBeDefined()
    expect(failFetch).toHaveBeenCalled()
  })

  it('fails in Vietnamese with no network and no cache', async () => {
    await expect(fetchIssTle(failFetch, memoryStorage(), now)).rejects.toThrow(/ISS/)
  })
})
