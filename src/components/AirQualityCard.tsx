import { WeatherStamp } from './WeatherStamp'
import { formatTime } from '../lib/format'
import type { AirQuality, AirQualityLevel } from '../lib/types'

interface Props {
  air: AirQuality | null
  loading?: boolean
  error?: string | null
  timeZone: string
  /** Show the reading for right now: only when the chosen night is tonight. */
  showCurrent?: boolean
}

const ADVICE: Record<AirQualityLevel, string> = {
  good: 'Không khí sạch, trời trong.',
  moderate: 'Chấp nhận được, vẫn ngắm bình thường.',
  sensitive: 'Người nhạy cảm nên đeo khẩu trang nếu ngồi ngoài lâu.',
  unhealthy: 'Không khí xấu: nên đeo khẩu trang, hạn chế ngồi ngoài lâu.',
  'very-unhealthy': 'Không khí rất xấu: nên ngắm qua cửa sổ thay vì ra ngoài.',
  hazardous: 'Không khí nguy hại: ở trong nhà.',
}

const SEGMENTS: { level: AirQualityLevel; to: number }[] = [
  { level: 'good', to: 50 },
  { level: 'moderate', to: 100 },
  { level: 'sensitive', to: 150 },
  { level: 'unhealthy', to: 200 },
  { level: 'very-unhealthy', to: 300 },
]
const SCALE_MAX = 300
/** Above this PM2.5 (µg/m³) the sky looks visibly hazy. */
const HAZY_PM25 = 35

const levelColor = (level: AirQualityLevel) => `var(--aqi-${level})`

export function AirQualityCard({ air, loading, error, timeZone, showCurrent }: Props) {
  // The headline reading: now if tonight, else the worst forecast hour of that night.
  const main = (showCurrent ? air?.current : null) ?? air?.nightWorst ?? null
  const worst = air?.nightWorst

  return (
    <section aria-labelledby="air-title" className="rounded-2xl border border-line bg-panel/80 p-5">
      <h2 id="air-title" className="text-sm text-muted">
        Không khí {showCurrent && air?.current ? 'bây giờ' : 'đêm đó'}
      </h2>

      {loading && <div aria-busy className="mt-2 h-24 animate-pulse rounded-lg bg-raised motion-reduce:animate-none" />}

      {!loading && !main && <p className="mt-2 text-ink">{error ?? 'Chưa có dữ liệu không khí cho ngày này.'}</p>}

      {!loading && main && (
        <>
          <p className="mt-1 flex items-baseline gap-3">
            <span className="font-display text-5xl font-semibold leading-none text-ink">{Math.round(main.usAqi)}</span>
            <span className="flex items-center gap-2 font-display text-2xl text-ink">
              <span aria-hidden className="h-3 w-3 rounded-full" style={{ background: levelColor(main.level) }} />
              {main.label}
            </span>
          </p>
          <p className="mt-1 text-sm text-muted">
            AQI (chuẩn Mỹ). Bụi mịn PM2.5 {main.pm25.toFixed(0)} µg/m³.
          </p>

          <div className="relative mt-4" aria-hidden>
            <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full">
              {SEGMENTS.map((s, i) => (
                <div
                  key={s.level}
                  className="h-full"
                  style={{ flex: s.to - (SEGMENTS[i - 1]?.to ?? 0), background: levelColor(s.level) }}
                />
              ))}
            </div>
            <div
              className="absolute -top-1 h-3.5 w-1 -translate-x-1/2 rounded-full bg-ink ring-2 ring-panel"
              style={{ left: `${(Math.min(main.usAqi, SCALE_MAX) / SCALE_MAX) * 100}%` }}
            />
          </div>

          <p className="mt-4 text-ink">{ADVICE[main.level]}</p>
          {main.pm25 > HAZY_PM25 && (
            <p className="mt-1 text-ink">Bụi mịn cao làm trời mờ đục: sao mờ và Ngân Hà sẽ khó thấy.</p>
          )}
          {showCurrent && worst && air?.current && (
            <p className="mt-1 text-sm text-muted">
              Trong đêm tệ nhất AQI {Math.round(worst.usAqi)} lúc {formatTime(worst.time, timeZone)}.
            </p>
          )}
        </>
      )}
      <WeatherStamp update={air?.update} timeZone={timeZone} />
    </section>
  )
}
