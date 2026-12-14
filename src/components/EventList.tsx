import { formatDate, formatPercent, formatTime } from '../lib/format'
import { isDuringNight } from '../lib/summary'
import type { NightWindow, SkyEvent } from '../lib/types'

interface Props {
  events: SkyEvent[]
  timeZone: string
  /** Events before this instant are shown as "just peaked". */
  now: Date
  /** The night being viewed: its events get a tag. */
  night?: NightWindow
  /** Tag text, e.g. "Đêm nay" or "Đêm đang xem". */
  nightLabel?: string
}

function calendarLink(event: SkyEvent, timeZone: string) {
  const stamp = (date: Date) => date.toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z'
  const end = new Date(+event.time + 30 * 60_000)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${stamp(event.time)}/${stamp(end)}`,
    ctz: timeZone,
    details: event.description,
  })
  return `https://calendar.google.com/calendar/render?${params}`
}

function facts(e: SkyEvent): string | null {
  switch (e.kind) {
    case 'meteor-shower':
      return `Tối đa ${e.zhr}/giờ, trăng sáng ${formatPercent(e.moonIllumination)}`
    case 'lunar-eclipse':
      return e.visibleHere ? 'Thấy được từ chỗ bạn' : 'Không thấy từ chỗ bạn'
    case 'solar-eclipse':
      return `Che ${formatPercent(e.obscuration)} Mặt Trời`
    case 'conjunction':
      return `Cách nhau ${e.separation.toFixed(1)}°`
    default:
      return null
  }
}

/** Marks for event kinds: simple shapes that read at a glance. */
function Mark({ kind }: { kind: SkyEvent['kind'] }) {
  const common = 'h-4 w-4 shrink-0'
  switch (kind) {
    case 'full-moon':
      return <svg viewBox="0 0 16 16" className={common} aria-hidden><circle cx="8" cy="8" r="6" className="fill-ink" /></svg>
    case 'new-moon':
      return <svg viewBox="0 0 16 16" className={common} aria-hidden><circle cx="8" cy="8" r="5.5" className="fill-none stroke-muted" strokeWidth="1.2" /></svg>
    case 'meteor-shower':
      return <svg viewBox="0 0 16 16" className={common} aria-hidden><path d="M2 2 11 11" className="stroke-muted" strokeWidth="1.2" strokeLinecap="round" /><circle cx="12" cy="12" r="2" className="fill-glow" /></svg>
    case 'conjunction':
      return <svg viewBox="0 0 16 16" className={common} aria-hidden><circle cx="5.5" cy="8" r="2.5" className="fill-ink" /><circle cx="11.5" cy="8" r="1.8" className="fill-muted" /></svg>
    default:
      return <svg viewBox="0 0 16 16" className={common} aria-hidden><circle cx="8" cy="8" r="6" className="fill-faint" /><circle cx="10" cy="7" r="5" className="fill-night" /></svg>
  }
}

export function EventList({ events, timeZone, now, night, nightLabel = 'Đêm nay' }: Props) {
  return (
    <section aria-labelledby="events-title">
      <h2 id="events-title" className="font-display text-2xl text-ink">
        Sắp tới trên bầu trời
      </h2>
      {events.length === 0 ? (
        <p className="mt-2 text-muted">Hai tháng tới không có sự kiện đáng chú ý.</p>
      ) : (
        <ol className="mt-3">
          {events.map((e) => {
            const past = e.time < now
            const extra = facts(e)
            const onNight = !!night && isDuringNight(e, night, timeZone)
            return (
              <li
                key={e.id}
                className={`grid grid-cols-[5.5rem_1fr] gap-3 border-t border-line py-3 ${onNight ? '-mx-3 rounded-xl border-transparent bg-accent/10 px-3' : ''}`}
              >
                <div className="tabular-nums">
                  <div className="whitespace-nowrap text-ink">{formatDate(e.time, timeZone)}</div>
                  <div className="text-sm text-muted">{formatTime(e.time, timeZone)}</div>
                </div>
                <div className="min-w-0">
                  <h3 className="flex items-center gap-2 font-medium text-ink">
                    <Mark kind={e.kind} />
                    <span>{e.title}</span>
                  </h3>
                  {onNight && (
                    <span className="mt-1 inline-block rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-night">{nightLabel}</span>
                  )}
                  {past && e.kind === 'meteor-shower' && <p className="mt-0.5 text-sm text-accent">Vừa qua đỉnh, đêm nay vẫn còn sao băng.</p>}
                  <p className="mt-0.5 text-sm text-muted">{e.description}</p>
                  {extra && <p className="mt-0.5 text-sm text-ink">{extra}</p>}
                  <a href={calendarLink(e, timeZone)} target="_blank" rel="noopener noreferrer"
                    aria-label={`Thêm vào Google Calendar · ${e.title}`}
                    className="inline-block py-2 text-sm text-accent hover:underline focus-visible:outline-accent">
                    Thêm vào Google Calendar ↗
                  </a>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
