import { useState } from 'react'
import { useKeyedAsync } from '../hooks/useKeyedAsync'
import { formatDate, formatTime } from '../lib/format'
import { samePlace, saveFavorites } from '../lib/location'
import { cloudVerdict } from '../lib/summary'
import { zonedTimeToUtc } from '../lib/time'
import type { Location, NightForecast } from '../lib/types'
import { forecastNights } from '../lib/weather/planner'

interface Props {
  location: Location
  date: string
  selected: NightForecast | null
  week: NightForecast[] | null
  error: string | null
  favorites: Location[]
  onFavorites: (places: Location[]) => void
  onLocation: (place: Location) => void
  onDate: (date: string) => void
}

export function NightPlanner(props: Props) {
  const { location, date, selected, week, favorites, onFavorites, onDate } = props
  const [compare, setCompare] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const others = favorites.filter((place) => !samePlace(place, location))
  const saved = others.length !== favorites.length
  const label = (day: string) => formatDate(zonedTimeToUtc(day, 12, location.timezone), location.timezone)
  const best = week?.reduce<NightForecast | null>((top, day) =>
    (day.score ?? -1) > (top?.score ?? -1) ? day : top, null)
  function toggleFavorite() {
    const next = saved ? others : [...favorites, location]
    onFavorites(next)
    setSaveError(!saveFavorites(next))
  }

  return (
    <section className="rounded-2xl border border-line bg-panel/80 p-4 sm:p-5" aria-labelledby="planner">
      <div className="flex items-center justify-between gap-2">
        <h2 id="planner" className="font-display text-xl">Điểm ngắm sao</h2>
        <p className="text-sm text-muted" aria-live="polite">
          <strong className="font-display text-3xl text-accent">{selected?.score ?? '—'}</strong> / 100
        </p>
      </div>
      <p className="break-words text-sm text-muted">{label(date)} · {location.name}</p>
      <details className="text-sm text-muted">
        <summary className="cursor-pointer py-1 hover:text-ink">Cách tính điểm</summary>
        <p>Điểm trung bình cả đêm dựa trên mây, tầm nhìn và độ ẩm. Mỗi giờ giảm điểm theo khả năng mưa và giảm thêm tối đa 30% khi trăng sáng trên đường chân trời. Chưa tính ánh đèn đô thị.</p>
      </details>
      <div className="mt-3 grid grid-cols-7 gap-1" role="group" aria-label="Dự báo 7 đêm">
        {week?.map((day, i) => {
          const [weekday, shortDate] = label(day.date).split(', ')
          return (
            <button key={day.date} type="button" aria-pressed={date === day.date} onClick={() => onDate(day.date)}
              aria-label={`${label(day.date)}, ${day.score === null ? 'chưa có điểm' : day.score + ' điểm'}`}
              className="rounded-lg border border-line py-2 text-xs text-muted hover:bg-raised aria-pressed:border-accent aria-pressed:bg-raised focus-visible:outline-accent">
              <span className="block">{i === 0 ? 'Nay' : weekday}</span>
              <span className="block text-[0.6875rem] sm:text-xs">{shortDate}</span>
              <span className={`mt-1 block font-display text-xl ${day === best ? 'text-accent' : 'text-ink'}`}>{day.score ?? '—'}</span>
            </button>
          )
        })}
      </div>
      <p className="mt-2 text-sm text-muted">
        {props.error ?? (!week ? 'Đang tải dự báo 7 đêm…' : best
          ? `Cao nhất · ${label(best.date)} · ${best.score}/100`
          : 'Chưa có điểm cho 7 đêm tới.')}
      </p>
      <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-line pt-3 text-sm">
        <button type="button" className="py-2 text-accent hover:underline" aria-pressed={saved} onClick={toggleFavorite}>
          {saved ? '★ Bỏ lưu địa điểm' : '☆ Lưu địa điểm'}
        </button>
        <button type="button" className="py-2 text-ink hover:underline" aria-expanded={compare} onClick={() => setCompare(!compare)}>
          {compare ? 'Ẩn so sánh' : 'So sánh địa điểm'}
        </button>
      </div>
      {saveError && <p role="alert" className="text-sm text-accent">Chỉ lưu được trong phiên này.</p>}
      {compare && (others.length
        ? <Comparison {...props} favorites={others} />
        : <p className="text-sm text-muted">Lưu một địa điểm rồi chọn nơi khác ở mục “Ngắm từ” để so sánh.</p>)}
    </section>
  )
}

function Comparison({ favorites, location, date, selected, onLocation }: Props) {
  const key = JSON.stringify([date, favorites])
  const results = useKeyedAsync(key, () => Promise.all(favorites.map(async (place) => {
    // Comparison requests must not replace the main offline forecast.
    const [night] = await forecastNights(place, date, 1, fetch).catch(() => [])
    return { place, night }
  })))
  const rows = [{ place: location, night: selected }, ...(results.value ?? [])]
  rows.sort((a, b) => (b.night?.score ?? -1) - (a.night?.score ?? -1))
  return (
    <div className="mt-2 text-sm">
      <p className="text-muted">Đêm {formatDate(zonedTimeToUtc(date, 12, location.timezone), location.timezone)} · Giờ địa phương</p>
      {results.loading && <p role="status">Đang so sánh…</p>}
      {rows.map(({ place, night }) => {
        const window = night?.forecast.bestWindow
        const clouds = cloudVerdict(night?.forecast ?? null)
        return (
          <button type="button" key={`${place.latitude},${place.longitude}`} onClick={() => onLocation(place)}
            disabled={samePlace(place, location)}
            className="flex w-full items-center justify-between gap-3 border-b border-line py-3 text-left enabled:hover:bg-raised disabled:text-accent">
            <span className="min-w-0 break-words">{place.name}
              <span className="block text-xs text-muted">{clouds && `Mây ${clouds.averageCloud}% · `}{window
                ? `Quang ${formatTime(window.start, place.timezone)}–${formatTime(window.end, place.timezone)}`
                : night?.forecast.hours.length ? 'Không có giờ quang' : 'Chưa có dự báo'}</span>
            </span>
            <span className="shrink-0">{night?.score ?? '—'}/100</span>
          </button>
        )
      })}
    </div>
  )
}
