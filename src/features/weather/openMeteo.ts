import { fetchWeather, weatherUpdate } from './fetchWeather'
/**
 * Hourly cloud forecast from Open-Meteo (free, no key) and a 0–100 "clear
 * sky" score for each hour of the night.
 */
import { upInterval } from '@/lib/summary'
import { addDays } from '@/lib/time'
import type { CloudForecast, CloudHour, Location, MoonInfo, NightWindow, ViewingWindow } from '@/lib/types'

const HOURLY = [
  'cloud_cover',
  'cloud_cover_low',
  'cloud_cover_mid',
  'cloud_cover_high',
  'visibility',
  'relative_humidity_2m',
  'precipitation_probability',
] as const

const HOUR = 3_600_000

/** Hours scoring at least this are "good" for findBestWindow. */
export const GOOD_SCORE = 60
/** Hours with at least this chance of rain are never "good". */
export const RAIN_LIKELY = 50

export const isGood = (h: CloudHour) => h.score >= GOOD_SCORE && h.precipitationProbability < RAIN_LIKELY

type Conditions = Omit<CloudHour, 'time' | 'score' | 'precipitationProbability'>

/**
 * 0 (overcast) – 100 (perfectly clear).
 * Cloud counts most: low cloud fully, mid at 70%, thin high cloud at 40%,
 * blended with total cover. Haze (visibility under 20 km) costs up to 25
 * points and humidity over 80% up to 10, since both dim faint objects.
 */
export function clarityScore(c: Conditions): number {
  const layered = Math.min(100, c.cloudCoverLow + 0.7 * c.cloudCoverMid + 0.4 * c.cloudCoverHigh)
  const cloud = 0.5 * c.cloudCover + 0.5 * layered
  const vis = Math.max(2000, Math.min(20000, c.visibility))
  const hazePenalty = (25 * (20000 - vis)) / 18000
  const humidityPenalty = c.relativeHumidity > 80 ? Math.min(10, (c.relativeHumidity - 80) / 2) : 0
  return Math.round(Math.max(0, Math.min(100, 100 - cloud - hazePenalty - humidityPenalty)))
}

/**
 * Longest run of consecutive good hours (score ≥ GOOD_SCORE, rain chance
 * under RAIN_LIKELY); ties go to the higher average. Null when none qualifies.
 */
export function findBestWindow(hours: CloudHour[]): ViewingWindow | null {
  let best: { from: number; to: number; avg: number } | null = null
  let i = 0
  while (i < hours.length) {
    if (!isGood(hours[i])) {
      i++
      continue
    }
    let j = i
    while (
      j + 1 < hours.length &&
      isGood(hours[j + 1]) &&
      hours[j + 1].time.getTime() - hours[j].time.getTime() === HOUR
    ) {
      j++
    }
    const run = hours.slice(i, j + 1)
    const avg = run.reduce((s, h) => s + h.score, 0) / run.length
    const len = j - i
    if (!best || len > best.to - best.from || (len === best.to - best.from && avg > best.avg)) {
      best = { from: i, to: j, avg }
    }
    i = j + 1
  }
  if (!best) return null
  return {
    start: hours[best.from].time,
    end: new Date(hours[best.to].time.getTime() + HOUR),
    averageScore: Math.round(best.avg),
  }
}

export function buildForecastUrl(location: Location, night: NightWindow, last = night): string {
  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    hourly: HOURLY.join(','),
    current: 'cloud_cover',
    timezone: 'auto',
    timeformat: 'unixtime',
    start_date: night.date,
    end_date: addDays(last.date, 1),
  })
  return `https://api.open-meteo.com/v1/forecast?${params}`
}

interface OpenMeteoResponse {
  current?: { time: number; cloud_cover: number | null }
  hourly: { time: number[] } & Record<(typeof HOURLY)[number], (number | null)[]>
}

/**
 * Forecast hours overlapping the night's dark window, scored, plus the best
 * viewing window. Throws an Error with a Vietnamese message on failure, e.g.
 * when the date is beyond Open-Meteo's 16-day horizon.
 */
export async function fetchCloudForecast(
  location: Location,
  night: NightWindow,
  fetchImpl: (url: string) => Promise<Response> = fetchWeather,
): Promise<CloudForecast> {
  return (await fetchCloudForecasts(location, [night], fetchImpl))[0]
}

export async function fetchCloudForecasts(
  location: Location,
  nights: NightWindow[],
  fetchImpl: (url: string) => Promise<Response> = fetchWeather,
): Promise<CloudForecast[]> {
  if (!nights.length) return []
  let res: Response
  try {
    res = await fetchImpl(buildForecastUrl(location, nights[0], nights.at(-1)))
  } catch {
    throw new Error('Không tải được dự báo mây. Kiểm tra kết nối mạng.')
  }
  // Open-Meteo answers 400 for dates outside its ~16-day forecast range.
  if (res.status === 400) throw new Error('Dự báo mây chỉ có cho khoảng 2 tuần tới.')
  if (!res.ok) throw new Error(`Không tải được dự báo mây (lỗi ${res.status}).`)
  const data = (await res.json()) as OpenMeteoResponse
  const update = weatherUpdate(res)
  return nights.map((night) => ({ ...forecastForNight(data, night), update }))
}

function forecastForNight({ hourly, current }: OpenMeteoResponse, night: NightWindow): CloudForecast {

  const start = night.darkStart.getTime()
  const end = night.darkEnd.getTime()
  const hours: CloudHour[] = []
  hourly.time.forEach((sec, i) => {
    const t = sec * 1000
    if (t + HOUR <= start || t >= end) return
    const cloudCover = hourly.cloud_cover[i]
    if (cloudCover == null) return
    const conditions: Conditions = {
      cloudCover,
      cloudCoverLow: hourly.cloud_cover_low[i] ?? cloudCover,
      cloudCoverMid: hourly.cloud_cover_mid[i] ?? 0,
      cloudCoverHigh: hourly.cloud_cover_high[i] ?? 0,
      visibility: hourly.visibility[i] ?? 20000,
      relativeHumidity: hourly.relative_humidity_2m[i] ?? 70,
    }
    hours.push({
      time: new Date(t),
      ...conditions,
      precipitationProbability: hourly.precipitation_probability[i] ?? 0,
      score: clarityScore(conditions),
    })
  })
  return {
    hours,
    bestWindow: findBestWindow(hours),
    current: current && current.cloud_cover != null ? { time: new Date(current.time * 1000), cloudCover: current.cloud_cover } : null,
  }
}

// Average over actual darkness, including partial hours at dusk and dawn.
export function viewingScore(hours: CloudHour[], night: NightWindow, moon: MoonInfo): number | null {
  const up = upInterval(moon.rise, moon.set, moon.peak.altitude, night.darkStart, night.darkEnd)
  let total = 0
  let duration = 0
  for (const hour of hours) {
    const start = Math.max(+hour.time, +night.darkStart)
    const end = Math.min(+hour.time + HOUR, +night.darkEnd)
    if (start >= end) continue
    const moonlit = up ? Math.max(0, Math.min(end, +up.end) - Math.max(start, +up.start)) : 0
    const dryScore = hour.score * (1 - hour.precipitationProbability / 100)
    total += dryScore * (end - start - 0.3 * moon.illumination * moonlit)
    duration += end - start
  }
  return duration ? Math.round(total / duration) : null
}
