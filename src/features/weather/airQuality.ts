import { fetchWeather, weatherUpdate } from './fetchWeather'
/**
 * Air quality from Open-Meteo's air-quality API (free, no key) for the exact
 * coordinates: the reading now and the worst hour of the night.
 */
import type { AirQuality, AirQualityLevel, AirQualityReading, Location, NightWindow } from '@/lib/types'

const VARS = 'us_aqi,pm2_5,pm10'
const HOUR = 3_600_000

const LEVELS: { max: number; level: AirQualityLevel; label: string }[] = [
  { max: 50, level: 'good', label: 'Tốt' },
  { max: 100, level: 'moderate', label: 'Trung bình' },
  { max: 150, level: 'sensitive', label: 'Kém' },
  { max: 200, level: 'unhealthy', label: 'Xấu' },
  { max: 300, level: 'very-unhealthy', label: 'Rất xấu' },
  { max: Infinity, level: 'hazardous', label: 'Nguy hại' },
]

/** US AQI band, named with the Vietnamese AQI category words. */
export function aqiLevel(usAqi: number): { level: AirQualityLevel; label: string } {
  const band = LEVELS.find((b) => usAqi <= b.max)!
  return { level: band.level, label: band.label }
}

export function buildAirQualityUrl(location: Location): string {
  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: VARS,
    hourly: VARS,
    timezone: 'auto',
    timeformat: 'unixtime',
    forecast_days: '7',
    past_days: '1',
  })
  return `https://air-quality-api.open-meteo.com/v1/air-quality?${params}`
}

type Num = number | null
interface Response_ {
  current?: { time: number; us_aqi: Num; pm2_5: Num; pm10: Num }
  hourly?: { time: number[]; us_aqi: Num[]; pm2_5: Num[]; pm10: Num[] }
}

function reading(time: number, usAqi: Num, pm25: Num, pm10: Num): AirQualityReading | null {
  if (usAqi == null) return null
  return { time: new Date(time * 1000), usAqi, pm25: pm25 ?? 0, pm10: pm10 ?? 0, ...aqiLevel(usAqi) }
}

export async function fetchAirQuality(
  location: Location,
  night: NightWindow,
  fetchImpl: (url: string) => Promise<Response> = fetchWeather,
): Promise<AirQuality> {
  let res: Response
  try {
    res = await fetchImpl(buildAirQualityUrl(location))
  } catch {
    throw new Error('Không tải được chất lượng không khí. Kiểm tra kết nối mạng.')
  }
  if (!res.ok) throw new Error(`Không tải được chất lượng không khí (lỗi ${res.status}).`)
  const body = (await res.json()) as Response_

  const c = body.current
  const current = c ? reading(c.time, c.us_aqi, c.pm2_5, c.pm10) : null

  let nightWorst: AirQualityReading | null = null
  const h = body.hourly
  h?.time.forEach((sec, i) => {
    const t = sec * 1000
    if (t + HOUR <= night.darkStart.getTime() || t >= night.darkEnd.getTime()) return
    const r = reading(sec, h.us_aqi[i], h.pm2_5[i], h.pm10[i])
    if (r && (!nightWorst || r.usAqi > nightWorst.usAqi)) nightWorst = r
  })
  return { current, nightWorst, update: weatherUpdate(res) }
}
