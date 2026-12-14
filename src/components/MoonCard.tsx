import { azimuthToDirection, formatAltitude, formatPercent, formatTime } from '../lib/format'
import { litPath } from '../lib/moonShape'
import type { MoonInfo } from '../lib/types'

export function MoonPhaseIcon({ moon, size = 96 }: { moon: MoonInfo; size?: number }) {
  const r = 46
  const waning = moon.phaseAngle > 180
  return (
    <svg viewBox="-50 -50 100 100" width={size} height={size} role="img" aria-label={`${moon.phaseName}, sáng ${formatPercent(moon.illumination)}`}>
      <circle r={r} className="fill-night stroke-line" strokeWidth={1.5} />
      <path d={litPath(moon.illumination, r)} transform={waning ? 'scale(-1 1)' : undefined} className="fill-ink" />
    </svg>
  )
}

export function MoonCard({ moon, timeZone }: { moon: MoonInfo; timeZone: string }) {
  const t = (d: Date | null) => formatTime(d, timeZone)
  return (
    <section aria-labelledby="moon-title" className="flex items-center gap-5 rounded-2xl border border-line bg-panel/80 p-5">
      <MoonPhaseIcon moon={moon} />
      <div className="min-w-0">
        <h2 id="moon-title" className="font-display text-2xl text-ink">
          {moon.phaseName}
        </h2>
        <p className="mt-1 text-ink">Sáng {formatPercent(moon.illumination)} mặt đĩa.</p>
        <p className="mt-1 text-sm text-muted">
          Mọc {t(moon.rise)}, lặn {t(moon.set)}.
          {moon.peak.altitude > 0 &&
            ` Lúc trời tối, cao nhất ${formatAltitude(moon.peak.altitude)} hướng ${azimuthToDirection(moon.peak.azimuth)}.`}
        </p>
      </div>
    </section>
  )
}
