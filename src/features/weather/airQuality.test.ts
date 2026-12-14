import { aqiLevel, buildAirQualityUrl, fetchAirQuality } from './airQuality'
import { mockLocation, mockNight } from '@/test/mocks'

describe('aqiLevel', () => {
  it.each([
    [0, 'good', 'Tốt'],
    [50, 'good', 'Tốt'],
    [51, 'moderate', 'Trung bình'],
    [100, 'moderate', 'Trung bình'],
    [101, 'sensitive', 'Kém'],
    [151, 'unhealthy', 'Xấu'],
    [201, 'very-unhealthy', 'Rất xấu'],
    [301, 'hazardous', 'Nguy hại'],
  ])('US AQI %s → %s (%s)', (aqi, level, label) => {
    expect(aqiLevel(aqi)).toEqual({ level, label })
  })
})

describe('fetchAirQuality', () => {
  // mockNight: dark from 11:46Z to 22:44Z on 14 Dec 2026.
  const start = Date.UTC(2026, 11, 14, 0) / 1000
  const times = Array.from({ length: 30 }, (_, i) => start + i * 3600)
  const body = {
    current: { time: start + 5 * 3600, us_aqi: 60, pm2_5: 13.4, pm10: 16.9 },
    hourly: {
      time: times,
      us_aqi: times.map((_, i) => (i === 15 ? 112 : i === 3 ? 180 : 55)),
      pm2_5: times.map((_, i) => (i === 15 ? 40.2 : 12)),
      pm10: times.map(() => 20),
    },
  }
  const fakeFetch = (response: unknown, ok = true) =>
    vi.fn(async (url: string) => {
      void url
      return { ok, status: ok ? 200 : 400, json: async () => response } as Response
    })

  it('requests US AQI and particulates for the exact coordinates', () => {
    const url = new URL(buildAirQualityUrl(mockLocation))
    expect(url.origin + url.pathname).toBe('https://air-quality-api.open-meteo.com/v1/air-quality')
    expect(url.searchParams.get('latitude')).toBe('10.7769')
    expect(url.searchParams.get('longitude')).toBe('106.7009')
    expect(url.searchParams.get('current')).toBe('us_aqi,pm2_5,pm10')
    expect(url.searchParams.get('hourly')).toBe('us_aqi,pm2_5,pm10')
    // Not tied to the night's dates, so the current reading works for any chosen night.
    expect(url.searchParams.get('forecast_days')).toBe('7')
    expect(url.searchParams.get('past_days')).toBe('1')
  })

  it('returns the current reading and the worst hour of the dark window', async () => {
    const aq = await fetchAirQuality(mockLocation, mockNight, fakeFetch(body))
    expect(aq.current).toEqual({
      time: new Date(Date.UTC(2026, 11, 14, 5)),
      usAqi: 60,
      pm25: 13.4,
      pm10: 16.9,
      level: 'moderate',
      label: 'Trung bình',
    })
    // Hour 3 (180) is outside the dark window and must be ignored.
    expect(aq.nightWorst).toMatchObject({ time: new Date(Date.UTC(2026, 11, 14, 15)), usAqi: 112, pm25: 40.2, label: 'Kém' })
  })

  it('gives null night data when the night has no hourly values', async () => {
    const empty = { ...body, hourly: { time: [], us_aqi: [], pm2_5: [], pm10: [] } }
    expect((await fetchAirQuality(mockLocation, mockNight, fakeFetch(empty))).nightWorst).toBeNull()
  })

  it('explains failures in Vietnamese', async () => {
    await expect(fetchAirQuality(mockLocation, mockNight, fakeFetch({}, false))).rejects.toThrow(/chất lượng không khí/)
  })
})
