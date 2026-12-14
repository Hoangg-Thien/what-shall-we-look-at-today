import type { ReactNode } from 'react'
import { formatTime } from '../lib/format'
import { upInterval } from '../lib/summary'
import type { MilkyWayInfo, MoonInfo, NightWindow, PlanetVisibility } from '../lib/types'

interface Props {
  night: NightWindow
  moon: MoonInfo
  planets: PlanetVisibility[]
  milkyWay?: MilkyWayInfo
  timeZone: string
  now?: Date
}

const HOUR = 3_600_000

type Frame = { darkStart: number; darkEnd: number; now: number | null }

/**
 * The night from sunset to sunrise as one strip, with a row for the Moon and
 * each planet showing when it is above the horizon and when it is highest.
 */
export function VisibilityTimeline({ night, moon, planets, milkyWay, timeZone, now }: Props) {
  const from = night.sunset ?? new Date(night.darkStart.getTime() - HOUR)
  const to = night.sunrise ?? new Date(night.darkEnd.getTime() + HOUR)
  const span = to.getTime() - from.getTime()
  const pct = (d: Date) => Math.max(0, Math.min(100, ((d.getTime() - from.getTime()) / span) * 100))
  const t = (d: Date) => formatTime(d, timeZone)

  const ticks: Date[] = []
  for (let ms = Math.ceil(from.getTime() / HOUR) * HOUR; ms <= to.getTime(); ms += HOUR) ticks.push(new Date(ms))
  // Even hours only, and none so close to an edge that the label would be clipped.
  const labelled = ticks.filter((d) => Number(t(d).slice(0, 2)) % 2 === 0 && pct(d) > 4 && pct(d) < 96)

  const showNow = !!now && now > from && now < to
  const frame: Frame = { darkStart: pct(night.darkStart), darkEnd: pct(night.darkEnd), now: showNow ? pct(now!) : null }

  const rows = [
    {
      key: 'moon',
      name: 'Trăng',
      interval: upInterval(moon.rise, moon.set, moon.peak.altitude, from, to),
      peak: moon.peak,
      strong: moon.illumination > 0.5,
    },
    ...planets.map((p) => ({
      key: p.id,
      name: p.name.replace('Sao ', ''),
      interval: upInterval(p.rise, p.set, p.peak.altitude, from, to),
      peak: p.visible ? p.peak : null,
      strong: p.visible,
    })),
    ...(milkyWay?.window
      ? [{ key: 'milky-way', name: 'Ngân Hà', interval: milkyWay.window, peak: milkyWay.peak, strong: true }]
      : []),
  ].filter((r) => r.interval)

  return (
    <section aria-labelledby="timeline-title">
      <h2 id="timeline-title" className="font-display text-2xl text-ink">
        Khi nào thấy gì
      </h2>
      <p className="mt-1 text-sm text-muted">
        Thanh là lúc ở trên đường chân trời, vạch sáng là lúc lên cao nhất. Phần nền tối là lúc trời tối hẳn.
      </p>

      <div className="mt-4 grid grid-cols-[3.25rem_1fr] items-center gap-x-3 gap-y-1.5">
        {rows.map((r) => (
          <Row key={r.key} name={r.name}>
            <Track frame={frame} label={`${r.name} ở trên trời`}>
              <div
                className={`absolute top-1/2 h-2 -translate-y-1/2 rounded-full ${r.strong ? 'bg-ink/85' : 'bg-faint'}`}
                style={{ left: `${pct(r.interval!.start)}%`, width: `${pct(r.interval!.end) - pct(r.interval!.start)}%` }}
              />
              {r.peak && r.peak.altitude > 0 && (
                <div
                  title={`Cao nhất ${Math.round(r.peak.altitude)}° lúc ${t(r.peak.time)}`}
                  className="absolute top-1/2 h-4 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent"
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
    </section>
  )
}

function Track({ children, label, frame }: { children?: ReactNode; label: string; frame: Frame }) {
  return (
    <div className="relative h-7 overflow-hidden rounded-md bg-night/70" role="group" aria-label={label}>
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
