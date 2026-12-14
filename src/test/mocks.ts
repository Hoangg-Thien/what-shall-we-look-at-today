/**
 * Hand-written sample data for TP.HCM, night of 2026-12-14, shaped exactly like
 * src/lib/types.ts. Use it for component tests and for building UI before the
 * real calculations are wired in. Values are plausible, not authoritative.
 */
import type { AirQuality, CloudForecast, CloudHour, Location, MoonInfo, NightWindow, PlanetVisibility, SkyEvent } from '@/lib/types'

const t = (iso: string) => new Date(iso)

export const mockLocation: Location = {
  name: 'TP. Hồ Chí Minh',
  latitude: 10.7769,
  longitude: 106.7009,
  elevation: 10,
  timezone: 'Asia/Ho_Chi_Minh',
  source: 'preset',
  detail: 'Việt Nam',
}

export const mockNight: NightWindow = {
  date: '2026-12-14',
  sunset: t('2026-12-14T10:33:00Z'),
  sunrise: t('2026-12-14T23:57:00Z'),
  darkStart: t('2026-12-14T11:46:00Z'),
  darkEnd: t('2026-12-14T22:44:00Z'),
  isAstronomicallyDark: true,
}

export const mockPlanets: PlanetVisibility[] = [
  {
    id: 'Jupiter',
    name: 'Sao Mộc',
    rise: t('2026-12-14T13:10:00Z'),
    set: t('2026-12-15T01:50:00Z'),
    peak: { time: t('2026-12-14T19:30:00Z'), altitude: 72, azimuth: 175 },
    magnitude: -2.6,
    constellation: 'Cancer',
    when: 'night',
    visible: true,
  },
  {
    id: 'Saturn',
    name: 'Sao Thổ',
    rise: t('2026-12-14T03:05:00Z'),
    set: t('2026-12-14T15:15:00Z'),
    peak: { time: t('2026-12-14T11:46:00Z'), altitude: 55, azimuth: 235 },
    magnitude: 1.0,
    constellation: 'Pisces',
    when: 'night',
    visible: true,
  },
  {
    id: 'Mars',
    name: 'Sao Hỏa',
    rise: t('2026-12-14T17:40:00Z'),
    set: t('2026-12-15T06:20:00Z'),
    peak: { time: t('2026-12-14T22:44:00Z'), altitude: 58, azimuth: 120 },
    magnitude: 0.6,
    constellation: 'Leo',
    when: 'night',
    visible: true,
  },
  {
    id: 'Venus',
    name: 'Sao Kim',
    rise: t('2026-12-14T21:20:00Z'),
    set: t('2026-12-15T09:20:00Z'),
    peak: { time: t('2026-12-14T22:44:00Z'), altitude: 18, azimuth: 112 },
    magnitude: -4.6,
    constellation: 'Libra',
    when: 'night',
    visible: true,
  },
  {
    id: 'Mercury',
    name: 'Sao Thủy',
    rise: t('2026-12-14T23:10:00Z'),
    set: t('2026-12-15T11:05:00Z'),
    peak: { time: t('2026-12-14T22:44:00Z'), altitude: -6, azimuth: 115 },
    magnitude: -0.4,
    constellation: 'Scorpius',
    when: null,
    visible: false,
  },
]

export const mockMoon: MoonInfo = {
  phaseAngle: 62,
  phase: 'waxing-crescent',
  phaseName: 'Trăng lưỡi liềm đầu tháng',
  illumination: 0.27,
  rise: t('2026-12-14T03:00:00Z'),
  set: t('2026-12-14T14:50:00Z'),
  peak: { time: t('2026-12-14T11:46:00Z'), altitude: 38, azimuth: 230 },
}

export const mockEvents: SkyEvent[] = [
  {
    id: 'meteor-geminids-2026',
    kind: 'meteor-shower',
    time: t('2026-12-14T07:00:00Z'),
    title: 'Mưa sao băng Song Tử (Geminids)',
    description: 'Trận mưa sao băng mạnh nhất năm, tới 150 sao băng/giờ trong điều kiện lý tưởng.',
    showerId: 'geminids',
    zhr: 150,
    moonIllumination: 0.2,
    radiant: { ra: 7.47, dec: 32.5 },
  },
  {
    id: 'meteor-ursids-2026',
    kind: 'meteor-shower',
    time: t('2026-12-22T09:00:00Z'),
    title: 'Mưa sao băng Tiểu Hùng (Ursids)',
    description: 'Trận nhỏ, khoảng 10 sao băng/giờ.',
    showerId: 'ursids',
    zhr: 10,
    moonIllumination: 0.9,
    radiant: { ra: 14.47, dec: 75.8 },
  },
  {
    id: 'full-moon-2026-12-24',
    kind: 'full-moon',
    time: t('2026-12-24T01:28:00Z'),
    title: 'Trăng tròn',
    description: 'Mặt Trăng sáng cả đêm, không hợp để ngắm sao mờ.',
  },
  {
    id: 'conjunction-Venus-Mars-2027-01-02',
    kind: 'conjunction',
    time: t('2027-01-02T12:00:00Z'),
    title: 'Sao Kim gần Sao Hỏa',
    description: 'Hai hành tinh cách nhau 1.8°, nhìn về hướng Đông Nam trước bình minh.',
    bodies: ['Venus', 'Mars'],
    separation: 1.8,
  },
  {
    id: 'new-moon-2027-01-07',
    kind: 'new-moon',
    time: t('2027-01-07T20:24:00Z'),
    title: 'Trăng mới',
    description: 'Đêm không trăng, trời tối nhất để ngắm sao và thiên hà.',
  },
]

function hour(iso: string, low: number, mid: number, high: number, score: number): CloudHour {
  return {
    time: t(iso),
    cloudCover: Math.min(100, Math.round(low + mid * 0.6 + high * 0.3)),
    cloudCoverLow: low,
    cloudCoverMid: mid,
    cloudCoverHigh: high,
    visibility: 24000,
    relativeHumidity: 78,
    precipitationProbability: low > 50 ? 40 : 5,
    score,
  }
}

export const mockCloudForecast: CloudForecast = {
  hours: [
    hour('2026-12-14T12:00:00Z', 40, 20, 30, 52),
    hour('2026-12-14T13:00:00Z', 30, 10, 20, 66),
    hour('2026-12-14T14:00:00Z', 15, 5, 20, 81),
    hour('2026-12-14T15:00:00Z', 8, 0, 10, 90),
    hour('2026-12-14T16:00:00Z', 5, 0, 5, 94),
    hour('2026-12-14T17:00:00Z', 10, 5, 0, 88),
    hour('2026-12-14T18:00:00Z', 25, 10, 0, 72),
    hour('2026-12-14T19:00:00Z', 45, 30, 10, 45),
    hour('2026-12-14T20:00:00Z', 60, 40, 20, 28),
    hour('2026-12-14T21:00:00Z', 55, 30, 30, 33),
    hour('2026-12-14T22:00:00Z', 35, 20, 20, 55),
  ],
  bestWindow: { start: t('2026-12-14T14:00:00Z'), end: t('2026-12-14T18:00:00Z'), averageScore: 88 },
  current: { time: t('2026-12-14T05:00:00Z'), cloudCover: 62 },
}

export const mockAirQuality: AirQuality = {
  current: { time: t('2026-12-14T05:00:00Z'), usAqi: 60, pm25: 13.4, pm10: 16.9, level: 'moderate', label: 'Trung bình' },
  nightWorst: { time: t('2026-12-14T15:00:00Z'), usAqi: 74, pm25: 22.1, pm10: 27.5, level: 'moderate', label: 'Trung bình' },
}
