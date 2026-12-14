import { azimuthToDirection, formatAltitude, formatDate, formatTime } from '../lib/format'
import type { IssInfo } from '../lib/types'

interface Props {
  info: IssInfo | null
  loading?: boolean
  error?: string | null
  timeZone: string
}

/** Visible ISS passes tonight, or the next one. */
export function IssCard({ info, loading, error, timeZone }: Props) {
  const t = (d: Date) => formatTime(d, timeZone)
  return (
    <section aria-labelledby="iss-title" className="rounded-2xl border border-line bg-panel/80 p-5">
      <h2 id="iss-title" className="text-sm text-muted">
        Trạm vũ trụ ISS bay qua
      </h2>
      {loading && <div aria-busy className="mt-2 h-16 animate-pulse rounded-lg bg-raised motion-reduce:animate-none" />}
      {!loading && !info && <p className="mt-2 text-ink">{error ?? 'Chưa tính được lượt bay của ISS.'}</p>}
      {!loading && info && (
        <>
          {info.tonight.length > 0 ? (
            <ul className="mt-1 space-y-3">
              {info.tonight.map((p) => (
                <li key={p.start.getTime()}>
                  <p className="font-display text-3xl leading-tight text-ink">
                    {t(p.start)}–{t(p.end)}
                  </p>
                  <p className="mt-1 text-ink">
                    Hiện ở hướng {azimuthToDirection(p.startAzimuth)}, cao nhất {formatAltitude(p.peak.altitude)} lúc{' '}
                    {t(p.peak.time)}, mất ở hướng {azimuthToDirection(p.endAzimuth)}.
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <p className="mt-1 font-display text-2xl text-ink">Đêm nay không có lượt nào nhìn thấy được.</p>
              <p className="mt-2 text-sm text-muted">
                {info.next
                  ? `Lần tới: ${formatDate(info.next.start, timeZone)} lúc ${t(info.next.start)}, cao nhất ${formatAltitude(info.next.peak.altitude)}.`
                  : '7 ngày tới chưa có lượt nào nhìn thấy được.'}
              </p>
            </>
          )}
          <p className="mt-3 text-sm text-muted">
            Trông như một ngôi sao sáng trôi nhanh qua bầu trời, không nhấp nháy. Mỗi lượt chỉ vài phút.
          </p>
        </>
      )}
    </section>
  )
}
