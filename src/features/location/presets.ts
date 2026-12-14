import type { Location } from '@/lib/types'

const vn = (name: string, latitude: number, longitude: number, elevation: number): Location => ({
  name,
  latitude,
  longitude,
  elevation,
  timezone: 'Asia/Ho_Chi_Minh',
  source: 'preset',
  detail: 'Việt Nam',
})

export const PRESET_LOCATIONS: Location[] = [
  vn('TP. Hồ Chí Minh', 10.7769, 106.7009, 10),
  vn('Hà Nội', 21.0285, 105.8542, 15),
  vn('Đà Nẵng', 16.0544, 108.2022, 10),
  vn('Đà Lạt', 11.9404, 108.4583, 1500),
]

export const DEFAULT_LOCATION = PRESET_LOCATIONS[0]
