import { loadFavorites, saveFavorites, PRESET_LOCATIONS, getCurrentLocation, loadSavedLocation, placeToLocation, reverseGeocode, saveLocation, searchPlaces, STORAGE_KEY } from '.'
import type { Location } from '@/lib/types'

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

const feature = (props: Record<string, string>, lon: number, lat: number) => ({
  type: 'Feature',
  properties: props,
  geometry: { type: 'Point', coordinates: [lon, lat] },
})

const fakeFetch = (body: unknown, ok = true) =>
  vi.fn(async (url: string) => {
    void url
    return { ok, status: ok ? 200 : 500, json: async () => body } as Response
  })

describe('searchPlaces', () => {
  const response = {
    features: [
      feature({ name: 'đồi chè cầu đất', street: 'Quốc lộ 20', county: 'Phường Xuân Trường - Đà Lạt', state: 'Lâm Đồng', country: 'Việt Nam', countrycode: 'VN' }, 108.5603, 11.8777),
      feature({ name: 'Paris', state: 'Île-de-France', country: 'France', countrycode: 'FR', osm_value: 'city' }, 2.35, 48.85),
      feature({ name: 'Paris', state: 'Île-de-France', country: 'France', countrycode: 'FR', osm_value: 'city' }, 2.35, 48.85),
    ],
  }

  it('queries Photon, biased toward the current location', async () => {
    const f = fakeFetch(response)
    await searchPlaces('  doi che cau dat ', { latitude: 10.77, longitude: 106.7 }, f)
    const url = new URL(f.mock.calls[0][0])
    expect(url.origin + url.pathname).toBe('https://photon.komoot.io/api/')
    expect(url.searchParams.get('q')).toBe('doi che cau dat')
    expect(url.searchParams.get('lat')).toBe('10.77')
    expect(url.searchParams.get('lon')).toBe('106.7')
    expect(url.searchParams.get('limit')).toBe('8')
    // Local (Vietnamese) names, not the browser language's translations.
    expect(url.searchParams.get('lang')).toBe('default')
  })

  it('maps features to places with a readable detail line, dropping duplicates', async () => {
    const places = await searchPlaces('x y', undefined, fakeFetch(response))
    expect(places).toEqual([
      {
        name: 'Đồi chè cầu đất',
        detail: 'Quốc lộ 20, Phường Xuân Trường - Đà Lạt, Lâm Đồng, Việt Nam',
        latitude: 11.8777,
        longitude: 108.5603,
        countryCode: 'VN',
      },
      { name: 'Paris', detail: 'Île-de-France, France', latitude: 48.85, longitude: 2.35, countryCode: 'FR' },
    ])
  })

  it('returns nothing for short queries without calling the API, and for no results', async () => {
    const f = fakeFetch(response)
    expect(await searchPlaces(' a ', undefined, f)).toEqual([])
    expect(f).not.toHaveBeenCalled()
    expect(await searchPlaces('zzzz', undefined, fakeFetch({ features: [] }))).toEqual([])
  })

  it('throws a Vietnamese error when the API fails', async () => {
    await expect(searchPlaces('Hue', undefined, fakeFetch({}, false))).rejects.toThrow(/tìm địa điểm/)
  })
})

describe('placeToLocation', () => {
  const place = { name: 'Đồi chè cầu đất', detail: 'Lâm Đồng, Việt Nam', latitude: 11.8777, longitude: 108.5603, countryCode: 'VN' }

  it('looks up the time zone and elevation of the exact point', async () => {
    const f = fakeFetch({ timezone: 'Asia/Ho_Chi_Minh', elevation: 1619 })
    const loc = await placeToLocation(place, f)
    expect(loc).toEqual({ ...place, countryCode: undefined, timezone: 'Asia/Ho_Chi_Minh', elevation: 1619, source: 'search' })
    const url = new URL(f.mock.calls[0][0])
    expect(url.searchParams.get('timezone')).toBe('auto')
    expect(url.searchParams.get('latitude')).toBe('11.8777')
  })

  it('falls back to Vietnam time and sea level if the lookup fails', async () => {
    const loc = await placeToLocation(place, fakeFetch({}, false))
    expect(loc).toMatchObject({ timezone: 'Asia/Ho_Chi_Minh', elevation: 0 })
  })
})

describe('reverseGeocode', () => {
  it('names a GPS point by its ward or district, with the city below', async () => {
    const f = fakeFetch({
      features: [feature({ name: 'Khuôn viên UBND', district: 'Sài Gòn', city: 'Thành phố Hồ Chí Minh', country: 'Việt Nam', countrycode: 'VN' }, 106.7, 10.77)],
    })
    expect(await reverseGeocode(10.7769, 106.7009, f)).toEqual({ name: 'Sài Gòn', detail: 'Thành phố Hồ Chí Minh, Việt Nam' })
    const url = new URL(f.mock.calls[0][0])
    expect(url.origin + url.pathname).toBe('https://photon.komoot.io/reverse')
    expect(url.searchParams.get('lang')).toBe('default')
  })

  it('returns null when nothing is found or the request fails', async () => {
    expect(await reverseGeocode(0, 0, fakeFetch({ features: [] }))).toBeNull()
    expect(await reverseGeocode(0, 0, fakeFetch({}, false))).toBeNull()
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

  it('keeps favorites separate from the active place and skips invalid zones', () => {
    const s = memoryStorage()
    saveLocation(loc, s)
    expect(saveFavorites([PRESET_LOCATIONS[1], { ...loc, timezone: 'Invalid/Zone' }], s)).toBe(true)
    expect(loadFavorites(s)).toEqual([PRESET_LOCATIONS[1]])
    saveFavorites([], s)
    expect(loadFavorites(s)).toEqual([])
    expect(loadSavedLocation(s)).toEqual(loc)
  })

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
