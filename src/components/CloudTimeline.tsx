import { WeatherStamp } from './WeatherStamp'
import { formatTime } from '../lib/format'
import { cloudVerdict } from '../lib/summary'
import type { CloudForecast } from '../lib/types'

interface Props {
  forecast: CloudForecast | null
  loading?: boolean
  error?: string | null
  timeZone: string
  /** Show "now" cloud cover: only when the chosen night is tonight. */
  showCurrent?: boolean
}

/**
 * How cloudy the night is: the night's average cloud cover in big type, a
 * verdict, then one bar per dark hour (taller = more cloud) with the
 * clearest stretch marked.
 */
export function CloudTimeline({ forecast, loading, error, timeZone, showCurrent }: Props) {
  const t = (d: Date) => formatTime(d, timeZone)
  const verdict = cloudVerdict(forecast)
  const best = forecast?.bestWindow
  const inBest = (d: Date) => !!best && d >= best.start && d < best.end

  return (
    <section aria-labelledby="clouds-title" className="rounded-2xl border border-line bg-panel/80 p-5">
      <h2 id="clouds-title" className="text-sm text-muted">
        Mây {showCurrent ? 'đêm nay' : 'đêm đó'}
      </h2>

      {loading && (
        <div aria-busy className="mt-2 space-y-3">
          <div className="h-12 w-40 animate-pulse rounded-lg bg-raised motion-reduce:animate-none" />
          <div className="h-20 animate-pulse rounded-lg bg-raised motion-reduce:animate-none" />
        </div>
      )}

      {!loading && !verdict && <p className="mt-2 text-ink">{error ?? 'Chưa có dự báo mây cho đêm này.'}</p>}

      {!loading && verdict && forecast && (
        <>
          <p className="mt-1 flex items-baseline gap-3">
            <span className="font-display text-6xl font-semibold leading-none tracking-tight text-ink">
              {verdict.averageCloud}%
            </span>
            <span className="font-display text-2xl text-ink">{verdict.label}</span>
          </p>
          <p className="mt-3 text-ink">
            {best ? `Quang nhất ${t(best.start)}–${t(best.end)}.` : 'Không có giờ nào quang hẳn.'}
            {' '}
            {verdict.rain && verdict.rain.probability >= 20
              ? `Khả năng mưa cao nhất ${verdict.rain.probability}% lúc ${t(verdict.rain.time)}.`
              : 'Gần như không mưa.'}
            {showCurrent && forecast.current && (
              <span className="text-muted"> Bây giờ: mây {Math.round(forecast.current.cloudCover)}%.</span>
            )}
          </p>

          <ul className="mt-6 flex h-24 items-end gap-[3px]" aria-label="Mây theo giờ">
            {forecast.hours.map((h) => (
              <li
                key={h.time.getTime()}
                aria-label={`${t(h.time)}: mây ${h.cloudCover}%, mưa ${h.precipitationProbability}%`}
                title={`${t(h.time)}: mây ${h.cloudCover}%, mưa ${h.precipitationProbability}%`}
                className="relative flex h-full flex-1 items-end rounded-[3px] bg-raised/70"
              >
                <div
                  className={`w-full rounded-[3px] ${inBest(h.time) ? 'bg-accent' : 'bg-cloud/80'}`}
                  style={{ height: `${Math.max(4, h.cloudCover)}%` }}
                />
                {h.precipitationProbability >= 50 && (
                  <svg aria-hidden viewBox="0 0 8 10" className="absolute -top-3 left-1/2 h-2.5 w-2 -translate-x-1/2 fill-cloud">
                    <path d="M4 0C4 0 0 5 0 7a4 4 0 0 0 8 0C8 5 4 0 4 0z" />
                  </svg>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-1.5 flex gap-[3px] text-xs text-muted" aria-hidden>
            {forecast.hours.map((h, i) => (
              <span key={h.time.getTime()} className="flex-1 text-center tabular-nums">
                {i % 2 === 0 ? t(h.time).slice(0, 2) : ''}
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">
            Cột càng cao càng nhiều mây; giọt nước là giờ dễ mưa.{best && ' Cột màu vàng là khung giờ quang nhất.'}
          </p>
        </>
      )}
      <WeatherStamp update={forecast?.update} timeZone={timeZone} />
    </section>
  )
}
