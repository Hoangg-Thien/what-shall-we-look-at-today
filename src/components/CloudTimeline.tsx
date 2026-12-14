import type { ReactNode } from 'react'
import { formatTime } from '../lib/format'
import { upInterval } from '../lib/summary'
import type { CloudForecast, MoonInfo, NightWindow, PlanetVisibility } from '../lib/types'

interface Props {
  night: NightWindow
  forecast: CloudForecast | null
  forecastLoading?: boolean
  forecastError?: string | null
  moon: MoonInfo
  planets: PlanetVisibility[]
  timeZone: string
  now?: Date
}

const HOUR = 3_600_000

/**
 * The night from sunset to sunrise as one strip: hourly cloud, then a row for
 * the Moon and each planet showing when it is above the horizon.
 */
export function CloudTimeline({ night, forecast, forecastLoading, forecastError, moon, planets, timeZone, now }: Props) {
  const from = night.sunset ?? new Date(night.darkStart.getTime() - HOUR)
  const to = night.sunrise ?? new Date(night.darkEnd.getTime() + HOUR)
  const span = to.getTime() - from.getTime()
  const pct = (d: Date) => Math.max(0, Math.min(100, ((d.getTime() - from.getTime()) / span) * 100))
  const t = (d: Date) => formatTime(d, timeZone)

  const ticks: Date[] = []
  for (let ms = Math.ceil(from.getTime() / HOUR) * HOUR; ms <= to.getTime(); ms += HOUR) ticks.push(new Date(ms))
  // Even hours only, and none so close to an edge that the label would be clipped.
  const labelled = ticks.filter((d) => Number(t(d).slice(0, 2)) % 2 === 0 && pct(d) > 4 && pct(d) < 96)

  const showNow = now && now > from && now < to

  const frame = { darkStart: pct(night.darkStart), darkEnd: pct(night.darkEnd), now: showNow ? pct(now!) : null }

  const bodyRows = [
    {
      key: 'moon',
      name: 'Trăng',
      interval: upInterval(moon.rise, moon.set, moon.peak.altitude, from, to),
      peak: moon.peak,
      strength: 0.35 + 0.65 * moon.illumination,
    },
    ...planets
      .map((p) => ({
        key: p.id,
        name: p.name.replace('Sao ', ''),
        interval: upInterval(p.rise, p.set, p.peak.altitude, from, to),
        peak: p.visible ? p.peak : null,
        strength: p.visible ? 0.9 : 0.35,
      }))
      .filter((r) => r.interval),
  ]

  return (
    <section aria-labelledby="timeline-title">
      <h2 id="timeline-title" className="font-display text-2xl text-ink">
        Từng giờ trong đêm
      </h2>
      <p className="mt-1 text-sm text-muted">
        Phần sẫm là lúc trời tối hẳn. Cột mây càng cao, trời càng quang.
      </p>

      <div className="mt-4 grid grid-cols-[3.5rem_1fr] items-center gap-x-3 gap-y-1.5">
        <span className="text-sm text-muted">Mây</span>
        <Track frame={frame} label="Độ quang đãng theo giờ">
          {forecast?.bestWindow && (
            <div
              className="absolute inset-y-0 border-x border-glow/70 bg-accent/10"
              style={{ left: `${pct(forecast.bestWindow.start)}%`, width: `${pct(forecast.bestWindow.end) - pct(forecast.bestWindow.start)}%` }}
            />
          )}
          {forecast?.hours.map((h) => (
            <div
              key={h.time.getTime()}
              title={`${t(h.time)}: quang ${h.score}/100, mây ${h.cloudCover}%`}
              className="absolute bottom-0 px-px"
              style={{ left: `${pct(h.time)}%`, width: `${(HOUR / span) * 100}%`, height: '100%' }}
            >
              <div
                className="absolute inset-x-px bottom-0 rounded-t-[2px] bg-accent"
                style={{ height: `${Math.max(6, h.score)}%`, opacity: 0.3 + 0.7 * (h.score / 100) }}
              />
            </div>
          ))}
          {forecastLoading && <div className="absolute inset-0 animate-pulse bg-line/40 motion-reduce:animate-none" />}
          {!forecastLoading && !forecast && (
            <span className="absolute inset-0 flex items-center px-2 text-xs text-muted">
              {forecastError ?? 'Chưa có dự báo mây'}
            </span>
          )}
        </Track>

        {bodyRows.map((r) => (
          <Row key={r.key} name={r.name}>
            <Track frame={frame} label={`${r.name} ở trên trời`}>
              <div
                className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-ink"
                style={{
                  left: `${pct(r.interval!.start)}%`,
                  width: `${pct(r.interval!.end) - pct(r.interval!.start)}%`,
                  opacity: r.strength,
                }}
              />
              {r.peak && r.peak.altitude > 0 && (
                <div
                  title={`Cao nhất ${Math.round(r.peak.altitude)}° lúc ${t(r.peak.time)}`}
                  className="absolute top-1/2 h-4 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-glow"
                  style={{ left: `${pct(r.peak.time)}%` }}
                />
              )}
            </Track>
          </Row>
        ))}

        <span />
        <div className="relative h-5 text-xs text-muted" aria-hidden>
          {labelled.map((d) => (
            <span key={d.getTime()} className="absolute -translate-x-1/2 tabular-nums" style={{ left: `${pct(d)}%` }}>
              {t(d).slice(0, 2)}h
            </span>
          ))}
        </div>
      </div>

      {forecast?.bestWindow && (
        <p className="mt-3 text-sm text-ink">
          Đẹp nhất {t(forecast.bestWindow.start)}–{t(forecast.bestWindow.end)}, điểm quang {forecast.bestWindow.averageScore}/100.
        </p>
      )}
    </section>
  )
}

function Track({ children, label, frame }: { children?: ReactNode; label: string; frame: { darkStart: number; darkEnd: number; now: number | null } }) {
  return (
    <div className="relative h-8 overflow-hidden rounded-sm bg-night" role="group" aria-label={label}>
      <div className="absolute inset-y-0 left-0 bg-raised" style={{ width: `${frame.darkStart}%` }} />
      <div className="absolute inset-y-0 right-0 bg-raised" style={{ left: `${frame.darkEnd}%` }} />
      {children}
      {frame.now !== null && <div className="absolute inset-y-0 w-px bg-glow" style={{ left: `${frame.now}%` }} />}
    </div>
  )
}

function Row({ name, children }: { name: string; children: ReactNode }) {
  return (
    <>
      <span className="truncate text-sm text-muted">{name}</span>
      {children}
    </>
  )
}
