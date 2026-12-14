import { formatTime } from '../lib/format'
import type { TonightSummary as Summary } from '../lib/summary'
import type { NightWindow } from '../lib/types'

interface Props {
  summary: Summary
  night: NightWindow
  timeZone: string
  /** True while the cloud forecast is still loading, so the headline may change. */
  pending?: boolean
}

export function TonightSummary({ summary, night, timeZone, pending }: Props) {
  const t = (d: Date | null) => formatTime(d, timeZone)
  return (
    <section aria-labelledby="tonight-headline">
      <h1
        id="tonight-headline"
        aria-busy={pending}
        className={`font-display text-[2.2rem] font-semibold leading-[1.1] tracking-[-0.015em] text-ink sm:text-5xl ${pending ? 'opacity-70' : ''}`}
      >
        {summary.headline}
      </h1>
      <p className="mt-4 max-w-prose text-lg leading-relaxed text-ink">
        {summary.planets} {summary.moon}
      </p>
      {summary.events && <p className="mt-2 text-lg font-medium text-accent">{summary.events}</p>}

      <dl className="mt-6 grid grid-cols-[1fr_1.5fr_1fr] gap-3">
        <div>
          <dt className="text-sm text-muted">Hoàng hôn</dt>
          <dd className="font-display text-xl text-ink">{t(night.sunset)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">{night.isAstronomicallyDark ? 'Tối hẳn' : 'Tối nhất'}</dt>
          <dd className="whitespace-nowrap font-display text-xl text-ink">
            {t(night.darkStart)}–{t(night.darkEnd)}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Bình minh</dt>
          <dd className="font-display text-xl text-ink">{t(night.sunrise)}</dd>
        </div>
      </dl>
      {!night.isAstronomicallyDark && (
        <p className="mt-3 text-sm text-muted">Đêm nay trời không tối hẳn ở vĩ độ này; sao mờ sẽ khó thấy.</p>
      )}
    </section>
  )
}
