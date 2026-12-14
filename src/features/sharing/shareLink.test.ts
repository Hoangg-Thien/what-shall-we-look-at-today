import { decodeShare, encodeShare } from './shareLink'
import type { Location } from '@/lib/types'

const cauDat: Location = {
  name: 'Đồi chè Cầu Đất',
  detail: 'Lâm Đồng, Việt Nam',
  latitude: 11.877752,
  longitude: 108.560336,
  elevation: 1619,
  timezone: 'Asia/Ho_Chi_Minh',
  source: 'search',
}

describe('share links', () => {
  it('round-trips a place and a date through the query string', () => {
    const qs = encodeShare(cauDat, '2026-12-14')
    const { location, date } = decodeShare(`?${qs}`)
    expect(date).toBe('2026-12-14')
    expect(location).toEqual({ ...cauDat, latitude: 11.87775, longitude: 108.56034, source: 'link' })
  })

  it('keeps the query short and readable', () => {
    const qs = encodeShare(cauDat, '2026-12-14')
    expect(qs).toBe(
      'n=%C4%90%E1%BB%93i+ch%C3%A8+C%E1%BA%A7u+%C4%90%E1%BA%A5t&d=L%C3%A2m+%C4%90%E1%BB%93ng%2C+Vi%E1%BB%87t+Nam&lat=11.87775&lon=108.56034&el=1619&tz=Asia%2FHo_Chi_Minh&date=2026-12-14',
    )
  })

  it('ignores missing or invalid parts', () => {
    expect(decodeShare('')).toEqual({ location: null, date: null })
    expect(decodeShare('?lat=95&lon=10&n=x&tz=UTC').location).toBeNull()
    expect(decodeShare('?lat=10&lon=abc&n=x&tz=UTC').location).toBeNull()
    expect(decodeShare('?lat=10&lon=106&n=x&tz=Not/AZone').location).toBeNull()
    expect(decodeShare('?date=2026-13-40').date).toBeNull()
    expect(decodeShare('?date=hôm nay').date).toBeNull()
  })

  it('fills in sensible defaults for optional parts', () => {
    const { location } = decodeShare('?lat=10.5&lon=106.5&tz=Asia%2FHo_Chi_Minh')
    expect(location).toEqual({
      name: '10.50°B, 106.50°Đ',
      latitude: 10.5,
      longitude: 106.5,
      elevation: 0,
      timezone: 'Asia/Ho_Chi_Minh',
      source: 'link',
    })
  })
})
