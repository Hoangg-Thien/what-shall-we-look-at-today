import { azimuthToDirection, formatAltitude, formatDate, formatMagnitude, formatTime, formatPercent } from './format'

describe('azimuthToDirection', () => {
  it.each([
    [0, 'Bắc'],
    [44, 'Đông Bắc'],
    [90, 'Đông'],
    [135, 'Đông Nam'],
    [180, 'Nam'],
    [225, 'Tây Nam'],
    [270, 'Tây'],
    [315, 'Tây Bắc'],
    [359, 'Bắc'],
    [-90, 'Tây'],
    [450, 'Đông'],
  ])('%s° → %s', (az, name) => {
    expect(azimuthToDirection(az)).toBe(name)
  })
})

describe('formatTime', () => {
  it('formats 24-hour local time in the given zone', () => {
    expect(formatTime(new Date('2026-12-14T11:05:00Z'), 'Asia/Ho_Chi_Minh')).toBe('18:05')
    expect(formatTime(new Date('2026-12-14T17:00:00Z'), 'Asia/Ho_Chi_Minh')).toBe('00:00')
  })

  it('shows a dash for missing times', () => {
    expect(formatTime(null, 'UTC')).toBe('—')
  })
})

describe('formatDate', () => {
  it('formats a short weekday and day/month in Vietnamese', () => {
    expect(formatDate(new Date('2026-12-14T05:00:00Z'), 'Asia/Ho_Chi_Minh')).toBe('T2, 14/12')
  })

  it('uses CN for Sunday', () => {
    expect(formatDate(new Date('2026-12-13T05:00:00Z'), 'Asia/Ho_Chi_Minh')).toBe('CN, 13/12')
  })
})

describe('small formatters', () => {
  it('formats altitude, magnitude and percent', () => {
    expect(formatAltitude(42.36)).toBe('42°')
    expect(formatMagnitude(-2.345)).toBe('−2.3')
    expect(formatMagnitude(0.54)).toBe('0.5')
    expect(formatPercent(0.256)).toBe('26%')
  })
})
