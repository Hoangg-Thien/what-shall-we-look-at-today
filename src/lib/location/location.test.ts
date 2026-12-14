import { PRESET_LOCATIONS, getCurrentLocation, loadSavedLocation, saveLocation, searchLocations, STORAGE_KEY } from '.'
import type { Location } from '../types'

describe('PRESET_LOCATIONS', () => {
  it('has the four Vietnamese cities with sane coordinates', () => {
    expect(PRESET_LOCATIONS.map((l) => l.name)).toEqual(['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Đà Lạt'])
    for (const l of PRESET_LOCATIONS) {
      expect(l.latitude).toBeGreaterThan(8)
      expect(l.latitude).toBeLessThan(24)
      expect(l.longitude).toBeGreaterThan(102)
      expect(l.longitude).toBeLessThan(110)
      expect(l.timezone).toBe('Asia/Ho_Chi_Minh')
      expect(l.source).toBe('preset')
    }
    expect(PRESET_LOCATIONS.find((l) => l.name === 'Đà Lạt')!.elevation).toBeGreaterThan(1000)
  })
})

describe('getCurrentLocation', () => {
  function fakeGeo(result: { coords?: Partial<GeolocationCoordinates>; error?: { code: number } }): Geolocation {
    return {
      getCurrentPosition: (ok: PositionCallback, fail?: PositionErrorCallback | null) => {
        if (result.error) fail?.({ ...result.error, message: '', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError)
        else ok({ coords: result.coords, timestamp: 0 } as GeolocationPosition)
      },
    } as Geolocation
  }

  it('turns a GPS fix into a Location in the device time zone', async () => {
    const loc = await getCurrentLocation(fakeGeo({ coords: { latitude: 10.7712, longitude: 106.6981, altitude: 12 } }), 'Asia/Ho_Chi_Minh')
    expect(loc).toMatchObject({
      name: 'Vị trí của bạn',
      latitude: 10.7712,
      longitude: 106.6981,
      elevation: 12,
      timezone: 'Asia/Ho_Chi_Minh',
      source: 'gps',
      detail: '10.77°B, 106.70°Đ',
    })
  })

  it('formats southern and western coordinates', async () => {
    const loc = await getCurrentLocation(fakeGeo({ coords: { latitude: -33.87, longitude: -70.6, altitude: null } }), 'UTC')
    expect(loc.detail).toBe('33.87°N, 70.60°T')
    expect(loc.elevation).toBe(0)
  })

  it('explains a denied permission in Vietnamese', async () => {
    await expect(getCurrentLocation(fakeGeo({ error: { code: 1 } }), 'UTC')).rejects.toThrow('Bạn chưa cho phép truy cập vị trí.')
  })

  it('fails clearly when the browser has no geolocation', async () => {
    await expect(getCurrentLocation(undefined, 'UTC')).rejects.toThrow(/không hỗ trợ/)
  })
})

describe('searchLocations', () => {
  const response = {
    results: [
      { name: 'Ðà Lạt', latitude: 11.94646, longitude: 108.44193, elevation: 1483, timezone: 'Asia/Ho_Chi_Minh', country: 'Việt Nam', admin1: 'Lam Dong' },
      { name: 'Paris', latitude: 48.85, longitude: 2.35, timezone: 'Europe/Paris', country: 'Pháp' },
    ],
  }
  const fakeFetch = (body: unknown, ok = true) =>
    vi.fn(async (url: string) => {
      void url
      return { ok, status: ok ? 200 : 500, json: async () => body } as Response
    })

  it('queries Open-Meteo geocoding in Vietnamese', async () => {
    const f = fakeFetch(response)
    await searchLocations('  Da Lat ', f)
    const url = new URL(f.mock.calls[0][0])
    expect(url.origin + url.pathname).toBe('https://geocoding-api.open-meteo.com/v1/search')
    expect(url.searchParams.get('name')).toBe('Da Lat')
    expect(url.searchParams.get('language')).toBe('vi')
    expect(url.searchParams.get('count')).toBe('8')
  })

  it('maps results to Locations and fixes the Icelandic Ð in Vietnamese names', async () => {
    const [dalat, paris] = await searchLocations('Da Lat', fakeFetch(response))
    expect(dalat).toEqual({
      name: 'Đà Lạt',
      latitude: 11.94646,
      longitude: 108.44193,
      elevation: 1483,
      timezone: 'Asia/Ho_Chi_Minh',
      source: 'search',
      detail: 'Lam Dong, Việt Nam',
    })
    expect(paris).toMatchObject({ name: 'Paris', elevation: 0, detail: 'Pháp' })
  })

  it('returns nothing for short queries without calling the API, and for no results', async () => {
    const f = fakeFetch(response)
    expect(await searchLocations(' a ', f)).toEqual([])
    expect(f).not.toHaveBeenCalled()
    expect(await searchLocations('zzzz', fakeFetch({ generationtime_ms: 1 }))).toEqual([])
  })

  it('throws a Vietnamese error when the API fails', async () => {
    await expect(searchLocations('Hue', fakeFetch({}, false))).rejects.toThrow(/tìm địa điểm/)
  })
})

describe('saved location', () => {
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
  const loc: Location = PRESET_LOCATIONS[3]

  it('round-trips through storage', () => {
    const s = memoryStorage()
    expect(loadSavedLocation(s)).toBeNull()
    saveLocation(loc, s)
    expect(loadSavedLocation(s)).toEqual(loc)
  })

  it('ignores corrupt or malformed data', () => {
    const s = memoryStorage()
    s.setItem(STORAGE_KEY, '{not json')
    expect(loadSavedLocation(s)).toBeNull()
    s.setItem(STORAGE_KEY, JSON.stringify({ name: 'x', latitude: 'north' }))
    expect(loadSavedLocation(s)).toBeNull()
  })

  it('survives a storage that throws (private mode)', () => {
    const broken = { getItem: () => { throw new Error('denied') }, setItem: () => { throw new Error('denied') } } as unknown as Storage
    expect(loadSavedLocation(broken)).toBeNull()
    expect(() => saveLocation(loc, broken)).not.toThrow()
  })
})
