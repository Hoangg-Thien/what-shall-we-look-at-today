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
    <article className="rounded-2xl border border-line bg-panel/80 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-display text-2xl text-ink">{planet.name}</h3>
        <span className="text-sm tabular-nums text-muted">độ sáng {formatMagnitude(planet.magnitude)}</span>
      </div>
      {planet.when !== 'night' && planet.when && (
        <p className="mt-1 text-sm text-accent">
          {planet.when === 'evening-twilight' ? 'Lúc chạng vạng tối, ngay sau hoàng hôn' : 'Lúc chạng vạng sáng, trước bình minh'}
        </p>
      )}
      <p className="mt-3 flex items-baseline gap-2">
        <span className="font-display text-4xl leading-none text-accent">{formatAltitude(peak.altitude)}</span>
        <span className="text-ink">
          hướng {azimuthToDirection(peak.azimuth)}, lúc {t(peak.time)}
        </span>
      </p>
      <p className="mt-3 text-sm text-muted">
        {brightness(planet.magnitude)}. Mọc {t(planet.rise)}, lặn {t(planet.set)}. Chòm {planet.constellation}.
      </p>
    </article>
  )
}

/** Planets that stay low or below the horizon while it is dark: one quiet line. */
export function HiddenPlanets({ planets }: { planets: PlanetVisibility[] }) {
  if (planets.length === 0) return null
  return (
    <p className="text-sm text-muted">
      Không thấy đêm nay: {planets.map((p) => p.name).join(', ')} (quá gần Mặt Trời hoặc quá sát đường chân trời).
    </p>
  )
}
