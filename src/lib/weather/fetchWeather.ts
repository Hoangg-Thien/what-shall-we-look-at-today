// Keep the last forecast per provider, even before the service worker takes control.
export async function fetchWeather(url: string, fetchImpl = fetch, storage = () => window.localStorage): Promise<Response> {
  const key = 'toi-nay-ngam-gi:' + new URL(url).hostname
  let response: Response
  try {
    response = await fetchImpl(url)
  } catch (error) {
    const saved = storage().getItem(key)
    if (!saved) throw error
    const forecast = JSON.parse(saved)
    if (forecast.url !== url) throw error
    return Response.json({ hourly: forecast.hourly })
  }
  if (response.ok) {
    try {
      // A cached "current" reading would be misleading offline.
      const { hourly } = await response.clone().json()
      if (hourly) storage().setItem(key, JSON.stringify({ url, hourly }))
    } catch {
      // Storage may be unavailable. Keep the original response.
    }
  }
  return response
}
