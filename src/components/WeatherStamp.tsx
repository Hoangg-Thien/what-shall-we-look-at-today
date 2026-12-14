import { formatDate, formatTime } from '../lib/format'
import type { WeatherUpdate } from '../lib/types'

export function WeatherStamp({ update, timeZone }: { update?: WeatherUpdate; timeZone: string }) {
  if (!update) return null
  const { fetchedAt, cached } = update
  return (
    <p className={`mt-3 text-xs ${cached ? 'text-accent' : 'text-muted'}`}>
      {cached ? 'Dữ liệu đã lưu' : 'Đã tải'}
      {fetchedAt && <time dateTime={fetchedAt.toISOString()}> · {formatTime(fetchedAt, timeZone)} · {formatDate(fetchedAt, timeZone)}</time>}
    </p>
  )
}
