/** Plain-language summary of a night, and small helpers the UI shares. */
import { formatPercent, formatTime } from './format'
import { addDays, localDateString, timeZoneOffsetMs, zonedTimeToUtc } from './time'
import { BRIGHT_MOON } from './types'
import type { CloudForecast, MoonInfo, NightWindow, PlanetVisibility, SkyEvent } from './types'

export interface TonightSummary {
  headline: string
  planets: string
  moon: string
  /** Events falling on this night, e.g. "Đêm nay: Trăng tròn.", or null. */
  events: string | null
}

/** True when the event's instant lies between local noon of the night's date and noon the next day. */
export function isDuringNight(event: SkyEvent, night: NightWindow, timeZone: string): boolean {
  const from = zonedTimeToUtc(night.date, 12, timeZone)
  const to = zonedTimeToUtc(addDays(night.date, 1), 12, timeZone)
  return event.time >= from && event.time < to
}

function listVi(items: string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} và ${items.at(-1)}`
}

/** Time a body spends above the horizon within [from, to], or null if none. */
export function upInterval(
  rise: Date | null,
  set: Date | null,
  peakAltitude: number,
  from: Date,
  to: Date,
): { start: Date; end: Date } | null {
  let start: Date
  let end: Date
  if (rise && set) [start, end] = [rise, set]
  else if (rise) [start, end] = [rise, to]
  else if (set) [start, end] = [from, set]
  else if (peakAltitude > 0) [start, end] = [from, to]
  else return null
  if (start < from) start = from
  if (end > to) end = to
  return end > start ? { start, end } : null
}

export function moonImpact(moon: MoonInfo, night: NightWindow, timeZone: string): string {
  const up = upInterval(moon.rise, moon.set, moon.peak.altitude, night.darkStart, night.darkEnd)
  if (!up) return 'Trăng ở dưới đường chân trời khi trời tối, không cản trở ngắm sao.'
  if (moon.illumination < BRIGHT_MOON) return 'Trăng mờ, ít ảnh hưởng đến việc ngắm sao.'
  const impact = moon.illumination >= 0.6 ? 'Ánh trăng lấn át nhiều sao mờ.' : 'Ánh trăng làm nền trời sáng hơn.'
  if (up.start > night.darkStart) return `${impact} Nên ngắm trước ${formatTime(up.start, timeZone)} khi trăng chưa mọc.`
  if (up.end < night.darkEnd) return `${impact} Nên ngắm sau ${formatTime(up.end, timeZone)} khi trăng đã lặn.`
  return `${impact} Trăng hiện diện suốt đêm, nên ưu tiên các hành tinh sáng.`
}

function moonLine(moon: MoonInfo, night: NightWindow, timeZone: string): string {
  const lead = `${moon.phaseName}, sáng ${formatPercent(moon.illumination)}`
  const up = upInterval(moon.rise, moon.set, moon.peak.altitude, night.darkStart, night.darkEnd)
  const darkMs = night.darkEnd.getTime() - night.darkStart.getTime()
  const upMs = up ? up.end.getTime() - up.start.getTime() : 0
  if (moon.illumination >= 0.6 && upMs > darkMs / 3) return `${lead}: sẽ lấn ánh các sao mờ.`
  if (!up) return `${lead}, không lên trong lúc trời tối.`
  if (upMs >= darkMs - 60_000) return `${lead}, ở trên trời cả đêm.`
  if (up.start > night.darkStart) return `${lead}, mọc lúc ${formatTime(up.start, timeZone)}.`
  return `${lead}, lặn lúc ${formatTime(up.end, timeZone)}.`
}

export function summarizeTonight(input: {
  night: NightWindow
  planets: PlanetVisibility[]
  moon: MoonInfo
  forecast: CloudForecast | null
  timeZone: string
  events?: SkyEvent[]
}): TonightSummary {
  const { night, planets, moon, forecast, timeZone, events = [] } = input
  const t = (d: Date) => formatTime(d, timeZone)

  const overcast = !!forecast && !forecast.bestWindow && forecast.hours.length > 0
  let headline: string
  if (forecast?.bestWindow) headline = `Trời quang từ ${t(forecast.bestWindow.start)} đến ${t(forecast.bestWindow.end)}`
  else if ((cloudVerdict(forecast)?.rain?.probability ?? 0) >= RAIN_HEADLINE) headline = 'Có thể mưa tối nay'
  else if (overcast) headline = 'Nhiều mây cả đêm'
  else headline = `Trời tối từ ${t(night.darkStart)} đến ${t(night.darkEnd)}`

  const byBrightness = (a: PlanetVisibility, b: PlanetVisibility) => a.magnitude - b.magnitude
  const dark = planets.filter((p) => p.when === 'night').sort(byBrightness)
  const twilight = planets.filter((p) => p.when === 'evening-twilight' || p.when === 'morning-twilight').sort(byBrightness)
  const twilightText = listVi(
    twilight.map((p) => `${p.name} lúc ${p.when === 'evening-twilight' ? 'chạng vạng tối' : 'chạng vạng sáng'}`),
  )
  const seen = dark.length ? listVi(dark.map((p) => p.name)) : ''
  let planetLine: string
  if (!dark.length && !twilight.length) planetLine = 'Không có hành tinh nào lên cao trong lúc trời tối.'
  else {
    const body = dark.length ? (twilight.length ? `${seen}, thêm ${twilightText}` : seen) : twilightText
    planetLine = overcast ? `Nếu mây tan, sẽ thấy ${body}.` : `Thấy được ${body}.`
  }

  const tonight = events.filter((e) => isDuringNight(e, night, timeZone))
  return {
    headline,
    planets: planetLine,
    moon: moonLine(moon, night, timeZone),
    events: tonight.length ? `Đêm nay: ${listVi(tonight.map((e) => e.title))}.` : null,
  }
}

/** The night the user most likely means right now: before 06:00 it is still last night. */
export function tonightDate(now: Date, timeZone: string): string {
  const today = localDateString(now, timeZone)
  const localHour = new Date(now.getTime() + timeZoneOffsetMs(now, timeZone)).getUTCHours()
  return localHour < 6 ? addDays(today, -1) : today
}

export interface CloudVerdict {
  /** Mean total cloud cover over the night's hours, whole %. */
  averageCloud: number
  label: 'Trời quang' | 'Ít mây' | 'Nhiều mây' | 'Mây kín'
  /** The hour with the highest chance of rain, or null if no hour has any. */
  rain: { probability: number; time: Date } | null
}

/** Rain chance at or above which the summary leads with rain. */
const RAIN_HEADLINE = 50

/** How cloudy the night is overall, or null without forecast hours. */
export function cloudVerdict(forecast: CloudForecast | null): CloudVerdict | null {
  if (!forecast || forecast.hours.length === 0) return null
  const averageCloud = Math.round(forecast.hours.reduce((s, h) => s + h.cloudCover, 0) / forecast.hours.length)
  const label = averageCloud < 20 ? 'Trời quang' : averageCloud < 45 ? 'Ít mây' : averageCloud < 70 ? 'Nhiều mây' : 'Mây kín'
  const wettest = forecast.hours.reduce((a, b) => (b.precipitationProbability > a.precipitationProbability ? b : a))
  const rain = wettest.precipitationProbability > 0 ? { probability: wettest.precipitationProbability, time: wettest.time } : null
  return { averageCloud, label, rain }
}
