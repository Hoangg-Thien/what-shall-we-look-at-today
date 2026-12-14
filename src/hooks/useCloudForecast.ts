import { useEffect, useState } from 'react'
import { fetchCloudForecast } from '../lib/weather/openMeteo'
import type { CloudForecast, Location, NightWindow } from '../lib/types'

type Result = { key: string; forecast: CloudForecast | null; error: string | null }

/** Loads the cloud forecast for a night; refetches when the place or night changes. */
export function useCloudForecast(location: Location, night: NightWindow, fetcher = fetchCloudForecast) {
  const key = `${location.latitude},${location.longitude},${night.date}`
  const [result, setResult] = useState<Result | null>(null)

  useEffect(() => {
    let cancelled = false
    fetcher(location, night).then(
      (forecast) => !cancelled && setResult({ key, forecast, error: null }),
      (e: Error) => !cancelled && setResult({ key, forecast: null, error: e.message }),
    )
    return () => {
      cancelled = true
    }
    // `key` captures everything about location and night that matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const current = result?.key === key ? result : null
  return { forecast: current?.forecast ?? null, error: current?.error ?? null, loading: current === null }
}
