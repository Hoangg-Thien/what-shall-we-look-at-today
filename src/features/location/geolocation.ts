import { deviceTimeZone } from '@/lib/time'
import type { Location } from '@/lib/types'

const ERRORS: Record<number, string> = {
  1: 'Bạn chưa cho phép truy cập vị trí.',
  2: 'Không xác định được vị trí của bạn.',
  3: 'Lấy vị trí quá lâu, thử lại nhé.',
}

function formatCoords(lat: number, lon: number): string {
  const ns = lat >= 0 ? 'B' : 'N'
  const ew = lon >= 0 ? 'Đ' : 'T'
  return `${Math.abs(lat).toFixed(2)}°${ns}, ${Math.abs(lon).toFixed(2)}°${ew}`
}

function browserGeolocation(): Geolocation | undefined {
  return typeof navigator === 'undefined' ? undefined : navigator.geolocation
}

/** The device's position as a Location in the device's time zone. Rejects with a Vietnamese message. */
export function getCurrentLocation(
  geo: Geolocation | undefined = browserGeolocation(),
  timeZone: string = deviceTimeZone(),
): Promise<Location> {
  return new Promise((resolve, reject) => {
    if (!geo) {
      reject(new Error('Trình duyệt không hỗ trợ lấy vị trí.'))
      return
    }
    geo.getCurrentPosition(
      ({ coords }) =>
        resolve({
          name: 'Vị trí của bạn',
          latitude: coords.latitude,
          longitude: coords.longitude,
          elevation: coords.altitude ?? 0,
          timezone: timeZone,
          source: 'gps',
          detail: formatCoords(coords.latitude, coords.longitude),
        }),
      (err) => reject(new Error(ERRORS[err.code] ?? 'Không lấy được vị trí.')),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60_000 },
    )
  })
}
