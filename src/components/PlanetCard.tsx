import { azimuthToDirection, formatAltitude, formatMagnitude, formatTime } from '../lib/format'
import type { PlanetVisibility } from '../lib/types'

interface Props {
  planet: PlanetVisibility
  timeZone: string
}

/** How bright, in words, from the visual magnitude. */
function brightness(mag: number): string {
  if (mag < -3) return 'Sáng chói, dễ nhầm với máy bay'
  if (mag < -1) return 'Rất sáng, sáng hơn mọi ngôi sao'
  if (mag < 1) return 'Sáng như một ngôi sao sáng'
  return 'Sáng vừa, cần trời tối để thấy'
}

export function PlanetCard({ planet, timeZone }: Props) {
  const t = (d: Date | null) => formatTime(d, timeZone)
  const { peak } = planet
  return (
    <article className="border-t border-line py-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-display text-2xl text-ink">{planet.name}</h3>
        <span className="text-sm text-muted tabular-nums">độ sáng {formatMagnitude(planet.magnitude)}</span>
      </div>
      <p className="mt-1 text-ink">
        Lên cao nhất {formatAltitude(peak.altitude)} lúc {t(peak.time)}, hướng {azimuthToDirection(peak.azimuth)}.
      </p>
      <p className="mt-1 text-sm text-muted">
        {brightness(planet.magnitude)}. Mọc {t(planet.rise)}, lặn {t(planet.set)}. Trong chòm {planet.constellation}.
      </p>
    </article>
  )
}

/** Planets that stay low or below the horizon while it is dark: one quiet line each. */
export function HiddenPlanets({ planets }: { planets: PlanetVisibility[] }) {
  if (planets.length === 0) return null
  return (
    <p className="border-t border-line pt-4 text-sm text-muted">
      Không thấy đêm nay: {planets.map((p) => p.name).join(', ')} (ở dưới hoặc quá sát đường chân trời lúc trời tối).
    </p>
  )
}
