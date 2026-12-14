/**
 * Shared data contracts. Every module in src/lib produces or consumes these
 * shapes, and every component renders them. Change them only on purpose:
 * all the parallel tasks build against this file.
 *
 * Conventions
 * - Instants are `Date` objects (absolute UTC instants). Format them for
 *   display with src/lib/format.ts, passing the location's time zone.
 * - Calendar dates are `YYYY-MM-DD` strings in the location's time zone.
 * - Angles are degrees. Azimuth is measured from north through east (0–360).
 * - Percentages are 0–100; fractions (e.g. illumination) are 0–1.
 */

/** Where the user observes from. */
export interface Location {
  /** Display name, e.g. "TP. Hồ Chí Minh". */
  name: string
  /** Degrees, positive north. */
  latitude: number
  /** Degrees, positive east. */
  longitude: number
  /** Metres above sea level; 0 when unknown. */
  elevation: number
  /** IANA time zone, e.g. "Asia/Ho_Chi_Minh". */
  timezone: string
  /** How the location was chosen. */
  source: 'gps' | 'search' | 'preset' | 'link'
  /** Extra context shown under the name, e.g. "Lâm Đồng, Việt Nam". */
  detail?: string
}

/**
 * The night that begins on the evening of `date` (local calendar date).
 * `darkStart`–`darkEnd` is the observing window used everywhere else.
 */
export interface NightWindow {
  /** Local date of the evening, `YYYY-MM-DD`. */
  date: string
  /** Sunset that evening, or null if the Sun does not set. */
  sunset: Date | null
  /** Sunrise the next morning, or null if the Sun does not rise. */
  sunrise: Date | null
  /** Start of the observing window: astronomical dusk (Sun at −18°). */
  darkStart: Date
  /** End of the observing window: astronomical dawn (Sun at −18°). */
  darkEnd: Date
  /**
   * False when the Sun never reaches −18° that night (high latitudes in
   * summer). darkStart/darkEnd then fall back to sunset/sunrise, or to local
   * 22:00–04:00 if the Sun does not set at all.
   */
  isAstronomicallyDark: boolean
}

export type PlanetId = 'Mercury' | 'Venus' | 'Mars' | 'Jupiter' | 'Saturn'

/** A body's position at one instant. */
export interface SkyPosition {
  time: Date
  /** Degrees above the horizon (refraction included). */
  altitude: number
  /** Degrees from north through east. */
  azimuth: number
}

/** How a planet does tonight. */
export interface PlanetVisibility {
  id: PlanetId
  /** Vietnamese name, e.g. "Sao Mộc". */
  name: string
  /**
   * Rise and set of the pass that matters tonight: if the body is up at dusk,
   * the rise before dusk and the set after it; otherwise the next rise after
   * dusk and the set after that. Null when none within a day.
   */
  rise: Date | null
  set: Date | null
  /**
   * Highest point in the part of the night given by `when`: the dark window,
   * or the evening/morning twilight. When `when` is null, the highest point
   * of the dark window (which is below MIN_VISIBLE_ALTITUDE).
   */
  peak: SkyPosition
  /** Apparent visual magnitude at the peak (smaller = brighter). */
  magnitude: number
  /** IAU constellation name (Latin), e.g. "Gemini". */
  constellation: string
  /**
   * When it can be seen at least MIN_VISIBLE_ALTITUDE high: in full darkness,
   * else in evening twilight (civil dusk → dark) or morning twilight
   * (dark → civil dawn), else null. Mercury is usually a twilight planet.
   */
  when: PlanetWhen | null
  /** Same as `when !== null`. */
  visible: boolean
}

export type PlanetWhen = 'night' | 'evening-twilight' | 'morning-twilight'

/** Degrees above the horizon a planet must reach in the dark window to count as visible. */
export const MIN_VISIBLE_ALTITUDE = 10

/** Illumination above which moonlight can wash out the Milky Way. */
export const BRIGHT_MOON = 0.25

/** The bright core of the Milky Way (galactic centre, in Sagittarius) tonight. */
export interface MilkyWayInfo {
  /** Time inside the dark window when the core is at least MIN_VISIBLE_ALTITUDE high, or null. */
  window: { start: Date; end: Date } | null
  /** Highest point inside the dark window. */
  peak: SkyPosition
  /**
   * Longest part of `window` without a bright Moon (over 25% lit) above the
   * horizon: the time to go out. Null when the Moon spoils all of it.
   */
  moonFree: { start: Date; end: Date } | null
  /** Best continuous stretch with a clear forecast, or null if none. */
  photo?: { start: Date; end: Date; peak: SkyPosition } | null
  /** When `window` is null: the next night (YYYY-MM-DD) it can be seen, within a year. */
  nextVisibleDate: string | null
}

/** One pass of the ISS across the sky while it is visible (sunlit, observer in darkness, ≥ 10° up). */
export interface IssPass {
  start: Date
  /** Azimuth where it appears, degrees. */
  startAzimuth: number
  end: Date
  /** Azimuth where it disappears (sets or enters Earth's shadow), degrees. */
  endAzimuth: number
  /** Highest point while visible. */
  peak: SkyPosition
}

export interface IssInfo {
  /** Visible passes between sunset and sunrise of the night. */
  tonight: IssPass[]
  /** If none tonight: the next visible pass within a week, else null. */
  next: IssPass | null
}

export type MoonPhaseName =
  | 'new'
  | 'waxing-crescent'
  | 'first-quarter'
  | 'waxing-gibbous'
  | 'full'
  | 'waning-gibbous'
  | 'last-quarter'
  | 'waning-crescent'

export interface MoonInfo {
  /** Ecliptic longitude Moon − Sun, 0–360 (0 new, 90 first quarter, 180 full). */
  phaseAngle: number
  phase: MoonPhaseName
  /** Vietnamese phase name, e.g. "Trăng lưỡi liềm đầu tháng". */
  phaseName: string
  /** Lit fraction of the disc, 0–1. */
  illumination: number
  /** Same rule as PlanetVisibility.rise/set. */
  rise: Date | null
  set: Date | null
  /** Highest point inside the dark window (may be below 0 if it stays down). */
  peak: SkyPosition
}

export type SkyEvent =
  | MoonPhaseEvent
  | LunarEclipseEvent
  | SolarEclipseEvent
  | ConjunctionEvent
  | MeteorShowerEvent

interface SkyEventBase {
  /** Stable id, unique within a list, e.g. "full-moon-2026-12-24". */
  id: string
  /** The defining instant (peak, exact phase, closest approach). */
  time: Date
  /** Vietnamese title, e.g. "Trăng tròn". */
  title: string
  /** One-sentence Vietnamese explanation. */
  description: string
}

export interface MoonPhaseEvent extends SkyEventBase {
  kind: 'new-moon' | 'full-moon'
}

export interface LunarEclipseEvent extends SkyEventBase {
  kind: 'lunar-eclipse'
  eclipseType: 'penumbral' | 'partial' | 'total'
  /** True when the Moon is above the horizon at the location at peak. */
  visibleHere: boolean
}

export interface SolarEclipseEvent extends SkyEventBase {
  kind: 'solar-eclipse'
  eclipseType: 'partial' | 'annular' | 'total'
  /** Fraction of the Sun's disc covered at peak, seen from the location, 0–1. */
  obscuration: number
}

export interface ConjunctionEvent extends SkyEventBase {
  kind: 'conjunction'
  bodies: [PlanetId, PlanetId]
  /** Angular separation at closest approach, degrees. */
  separation: number
}

export interface MeteorShowerEvent extends SkyEventBase {
  kind: 'meteor-shower'
  showerId: string
  /** Zenithal hourly rate under ideal skies. */
  zhr: number
  /** Moon's lit fraction at the peak, 0–1. Above ~0.5 washes out faint meteors. */
  moonIllumination: number
  /** Radiant in J2000: right ascension in hours, declination in degrees. */
  radiant: { ra: number; dec: number }
}

export type SkyEventKind = SkyEvent['kind']

/** One forecast hour. */
export interface CloudHour {
  /** Start of the hour. */
  time: Date
  /** Total cloud cover, %. */
  cloudCover: number
  cloudCoverLow: number
  cloudCoverMid: number
  cloudCoverHigh: number
  /** Horizontal visibility, metres. */
  visibility: number
  /** Relative humidity at 2 m, %. */
  relativeHumidity: number
  /** Chance of rain in this hour, %. 0 when the model gives none. */
  precipitationProbability: number
  /** 0 (overcast) – 100 (perfectly clear), from clarityScore(). */
  score: number
}

/** A run of consecutive good hours. */
export interface ViewingWindow {
  start: Date
  /** End of the last hour in the window (exclusive). */
  end: Date
  averageScore: number
}

export interface WeatherUpdate {
  fetchedAt: Date | null
  cached: boolean
}

export interface CloudForecast {
  update?: WeatherUpdate
  /** Hours overlapping the night's dark window, in time order. */
  hours: CloudHour[]
  /** Best stretch of the night, or null when no hour is good enough. */
  bestWindow: ViewingWindow | null
  /** Cloud cover at the time of the request, or null if not reported. */
  current: { time: Date; cloudCover: number } | null
}

export type AirQualityLevel = 'good' | 'moderate' | 'sensitive' | 'unhealthy' | 'very-unhealthy' | 'hazardous'

/** One air-quality reading. US AQI scale (0–500); particulates in µg/m³. */
export interface AirQualityReading {
  time: Date
  usAqi: number
  pm25: number
  pm10: number
  level: AirQualityLevel
  /** Vietnamese level name, e.g. "Trung bình". */
  label: string
}

export interface AirQuality {
  update?: WeatherUpdate
  /** Right now, or null if not reported. */
  current: AirQualityReading | null
  /** Worst hour inside the night's dark window, or null if the night is outside the forecast. */
  nightWorst: AirQualityReading | null
}

export interface NightForecast {
  date: string
  forecast: CloudForecast
  score: number | null
}
