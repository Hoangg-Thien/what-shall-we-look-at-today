import { forecastNights } from '@/features/planner/planner'
import { viewingScore, clarityScore, fetchCloudForecast, findBestWindow, buildForecastUrl } from './openMeteo'
import { mockMoon, mockLocation, mockNight } from '@/test/mocks'
import type { CloudHour } from '@/lib/types'

const clear = {
  cloudCover: 0,
  cloudCoverLow: 0,
  cloudCoverMid: 0,
  cloudCoverHigh: 0,
  visibility: 30000,
  relativeHumidity: 60,
  precipitationProbability: 0,
}

describe('clarityScore', () => {
  it('is 100 for a clear, dry, transparent sky', () => {
    expect(clarityScore(clear)).toBe(100)
  })

  it('is 0 under low overcast', () => {
    expect(clarityScore({ ...clear, cloudCover: 100, cloudCoverLow: 100 })).toBe(0)
  })

  it('penalises low cloud more than the same amount of high cloud', () => {
    const low = clarityScore({ ...clear, cloudCover: 50, cloudCoverLow: 50 })
    const high = clarityScore({ ...clear, cloudCover: 50, cloudCoverHigh: 50 })
    expect(low).toBeLessThan(high)
  })

  it('penalises haze and humidity', () => {
    expect(clarityScore({ ...clear, visibility: 5000 })).toBeLessThan(90)
    expect(clarityScore({ ...clear, relativeHumidity: 98 })).toBeLessThan(100)
    expect(clarityScore({ ...clear, visibility: 5000 })).toBeGreaterThan(70)
  })

  it('stays within 0–100 and is an integer', () => {
    const s = clarityScore({ cloudCover: 100, cloudCoverLow: 100, cloudCoverMid: 100, cloudCoverHigh: 100, visibility: 100, relativeHumidity: 100 })
    expect(s).toBe(0)
    expect(Number.isInteger(clarityScore({ ...clear, cloudCover: 33, cloudCoverMid: 33 }))).toBe(true)
  })
})

function h(hourUtc: number, score: number): CloudHour {
  // `clear` includes precipitationProbability: 0.
  return { ...clear, time: new Date(Date.UTC(2026, 11, 14, hourUtc)), score }
}

it('scores rain and moonlight only while the Moon is up and distinguishes missing data', () => {
  const full = { ...mockMoon, illumination: 1 }
  expect(viewingScore([], mockNight, full)).toBeNull()
  expect(viewingScore([h(12, 100)], mockNight, full)).toBe(70)
  expect(viewingScore([h(16, 100)], mockNight, full)).toBe(100)
  expect(viewingScore([{ ...h(16, 100), precipitationProbability: 80 }], mockNight, full)).toBe(20)
})

describe('findBestWindow', () => {
  it('picks the longest run of good hours', () => {
    const w = findBestWindow([h(12, 70), h(13, 30), h(14, 80), h(15, 90), h(16, 85), h(17, 20)])
    expect(w).toEqual({ start: new Date(Date.UTC(2026, 11, 14, 14)), end: new Date(Date.UTC(2026, 11, 14, 17)), averageScore: 85 })
  })

  it('breaks ties by average score', () => {
    const w = findBestWindow([h(12, 65), h(13, 65), h(14, 10), h(15, 95), h(16, 90)])
    expect(w!.start).toEqual(new Date(Date.UTC(2026, 11, 14, 15)))
  })

  it('does not join hours across a gap in the data', () => {
    const w = findBestWindow([h(12, 90), h(14, 90)])
    expect(w!.end.getTime() - w!.start.getTime()).toBe(3_600_000)
  })

  it('never counts a likely-rain hour as good', () => {
    const rainy = { ...h(13, 90), precipitationProbability: 60 }
    const w = findBestWindow([h(12, 90), rainy, h(14, 90), h(15, 90)])
    expect(w!.start).toEqual(new Date(Date.UTC(2026, 11, 14, 14)))
  })

  it('returns null when no hour is good enough', () => {
    expect(findBestWindow([h(12, 20), h(13, 59)])).toBeNull()
    expect(findBestWindow([])).toBeNull()
  })
})

describe('fetchCloudForecast', () => {
  // mockNight: dark from 11:46Z to 22:44Z on 14 Dec 2026.
  const start = Date.UTC(2026, 11, 14, 0) / 1000
  const times = Array.from({ length: 30 }, (_, i) => start + i * 3600)
  const body = {
    utc_offset_seconds: 25200,
    current: { time: start + 5 * 3600, cloud_cover: 62 },
    hourly: {
      time: times,
      cloud_cover: times.map((_, i) => (i < 16 ? 0 : 100)),
      cloud_cover_low: times.map((_, i) => (i < 16 ? 0 : 100)),
      cloud_cover_mid: times.map(() => 0),
      cloud_cover_high: times.map(() => 0),
      visibility: times.map(() => 24140),
      relative_humidity_2m: times.map(() => 70),
      precipitation_probability: times.map((_, i) => (i === 20 ? 80 : i === 21 ? null : 5)),
    },
  }

  function fakeFetch(response: unknown, ok = true) {
    return vi.fn(async (url: string) => {
      void url
      return { ok, status: ok ? 200 : 400, json: async () => response } as Response
    })
  }

  it('requests seven nights once including the final morning, without reusing missing hours', async () => {
    const fetchImpl = fakeFetch(body)
    const week = await forecastNights(mockLocation, '2026-12-14', 7, fetchImpl)
    expect(fetchImpl).toHaveBeenCalledOnce()
    expect(new URL(fetchImpl.mock.calls[0][0]).searchParams.get('end_date')).toBe('2026-12-21')
    expect(week).toHaveLength(7)
    expect(week[0].score).toBeGreaterThan(0)
    expect(week[6]).toMatchObject({ date: '2026-12-20', score: null })
  })

  it('asks Open-Meteo for hourly cloud layers for the night’s dates', () => {
    const url = new URL(buildForecastUrl(mockLocation, mockNight))
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast')
    expect(url.searchParams.get('latitude')).toBe('10.7769')
    expect(url.searchParams.get('longitude')).toBe('106.7009')
    expect(url.searchParams.get('hourly')).toBe(
      'cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,visibility,relative_humidity_2m,precipitation_probability',
    )
    expect(url.searchParams.get('current')).toBe('cloud_cover')
    expect(url.searchParams.get('timezone')).toBe('auto')
    expect(url.searchParams.get('timeformat')).toBe('unixtime')
    expect(url.searchParams.get('start_date')).toBe('2026-12-14')
    expect(url.searchParams.get('end_date')).toBe('2026-12-15')
  })

  it('keeps only hours overlapping the dark window and scores them', async () => {
    const fetchImpl = fakeFetch(body)
    const fc = await fetchCloudForecast(mockLocation, mockNight, fetchImpl)
    expect(fetchImpl).toHaveBeenCalledOnce()
    const hours = fc.hours.map((x) => x.time.getUTCHours())
    expect(hours).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22])
    expect(fc.hours[0]).toMatchObject({ cloudCover: 0, visibility: 24140, relativeHumidity: 70, score: 100 })
    expect(fc.hours.at(-1)!.score).toBe(0)
    expect(fc.hours.find((x) => x.time.getUTCHours() === 20)!.precipitationProbability).toBe(80)
    // Missing probability (e.g. beyond the model's range) reads as 0.
    expect(fc.hours.find((x) => x.time.getUTCHours() === 21)!.precipitationProbability).toBe(0)
    expect(fc.bestWindow).toEqual({
      start: new Date(Date.UTC(2026, 11, 14, 11)),
      end: new Date(Date.UTC(2026, 11, 14, 16)),
      averageScore: 100,
    })
  })

  it('reports the cloud cover right now', async () => {
    const fc = await fetchCloudForecast(mockLocation, mockNight, fakeFetch(body))
    expect(fc.current).toEqual({ time: new Date(Date.UTC(2026, 11, 14, 5)), cloudCover: 62 })
    const { current, ...noCurrent } = body
    void current
    expect((await fetchCloudForecast(mockLocation, mockNight, fakeFetch(noCurrent))).current).toBeNull()
  })

  it('skips hours with missing cloud data', async () => {
    const withNull = { ...body, hourly: { ...body.hourly, cloud_cover: body.hourly.cloud_cover.map((v, i) => (i === 12 ? null : v)) } }
    const fc = await fetchCloudForecast(mockLocation, mockNight, fakeFetch(withNull))
    expect(fc.hours.map((x) => x.time.getUTCHours())).not.toContain(12)
  })

  it('explains that dates past the forecast horizon have no forecast', async () => {
    await expect(fetchCloudForecast(mockLocation, mockNight, fakeFetch({ error: true }, false))).rejects.toThrow(
      'Dự báo mây chỉ có cho khoảng 2 tuần tới.',
    )
  })

  it('throws a readable error when the network fails', async () => {
    const offline = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    })
    await expect(fetchCloudForecast(mockLocation, mockNight, offline)).rejects.toThrow(/Không tải được dự báo mây/)
  })
})
