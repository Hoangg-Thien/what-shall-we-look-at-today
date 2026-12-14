import { azimuthToDirection, formatAltitude, formatDate, formatTime } from '../lib/format'
import { zonedTimeToUtc } from '../lib/time'
import type { MilkyWayInfo } from '../lib/types'

interface Props {
  info: MilkyWayInfo
  timeZone: string
  loading?: boolean
  dark?: boolean
}

const sameRange = (a: { start: Date; end: Date } | null, b: { start: Date; end: Date } | null) =>
  !!a && !!b && a.start.getTime() === b.start.getTime() && a.end.getTime() === b.end.getTime()

/** When the Milky Way's core is up in the dark, and when the Moon leaves it alone. */
export function MilkyWayCard({ info, timeZone, loading, dark = true }: Props) {
  const t = (d: Date) => formatTime(d, timeZone)
  const { window, peak, photo, moonFree, nextVisibleDate } = info
  return (
    <section aria-labelledby="mw-title" className="rounded-2xl border border-line bg-panel/80 p-5">
      <h2 id="mw-title" className="text-sm text-muted">
        Lõi Ngân Hà
      </h2>
      {window ? (
        <>
          <p className="mt-1 font-display text-4xl leading-tight text-ink">
            {t(window.start)}–{t(window.end)}
          </p>
          <p className="mt-2 text-ink">
            Cao nhất {formatAltitude(peak.altitude)} hướng {azimuthToDirection(peak.azimuth)} lúc {t(peak.time)}.
          </p>
          <p className="mt-1 text-sm text-muted">
            {sameRange(moonFree, window)
              ? 'Không bị trăng làm lóa.'
              : moonFree
                ? `Từ ${t(moonFree.start)} đến ${t(moonFree.end)}, trăng không làm lóa.`
                : 'Trăng sáng ở trên trời suốt lúc này, Ngân Hà sẽ rất mờ.'}{' '}
            Cần chỗ tối, xa đèn đường.
          </p>
          {moonFree && (
            <p className="mt-3 text-sm text-accent">
              {!dark ? 'Trời chưa đủ tối để chụp lõi Ngân Hà.'
                : loading ? 'Đang xem dự báo cho giờ chụp…'
                : photo === undefined ? 'Chưa có dự báo mây để chọn giờ chụp.'
                : photo ? `Nên chụp từ ${t(photo.start)} đến ${t(photo.end)}. Lúc ${t(photo.peak.time)}, lõi Ngân Hà cao ${formatAltitude(photo.peak.altitude)} hướng ${azimuthToDirection(photo.peak.azimuth)}.`
                : 'Chưa có khung giờ chụp đủ quang và ít ánh trăng.'}
            </p>
          )}
        </>
      ) : (
        <>
          <p className="mt-1 font-display text-2xl text-ink">Không thấy đêm nay</p>
          <p className="mt-2 text-sm text-muted">
            Lõi Ngân Hà đang ở gần Mặt Trời hoặc quá thấp lúc trời tối.
            {nextVisibleDate &&
              ` Thấy lại từ đêm ${formatDate(zonedTimeToUtc(nextVisibleDate, 12, timeZone), timeZone)}.`}
          </p>
        </>
      )}
    </section>
  )
}
