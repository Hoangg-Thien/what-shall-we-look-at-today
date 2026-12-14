import { getMoonInfo, getNightWindow } from '@/features/sky/sky'
import { addDays } from '@/lib/time'
import type { Location, NightForecast } from '@/lib/types'
import { fetchCloudForecasts, viewingScore } from '@/features/weather/openMeteo'

export async function forecastNights(
  location: Location,
  first: string,
  count: number,
  fetchImpl?: (url: string) => Promise<Response>,
): Promise<NightForecast[]> {
  const nights = Array.from({ length: count }, (_, i) => getNightWindow(location, addDays(first, i)))
  const forecasts = await fetchCloudForecasts(location, nights, fetchImpl)
  return nights.map((night, i) => ({
    date: night.date,
    forecast: forecasts[i],
    score: viewingScore(forecasts[i].hours, night, getMoonInfo(location, night)),
  }))
}
