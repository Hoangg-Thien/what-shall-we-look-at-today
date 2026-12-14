import { addDays, localDateString, zonedTimeToUtc } from './time'

describe('zonedTimeToUtc', () => {
  it('converts a Ho Chi Minh wall-clock time (UTC+7)', () => {
    expect(zonedTimeToUtc('2026-12-14', 12, 'Asia/Ho_Chi_Minh').toISOString()).toBe(
      '2026-12-14T05:00:00.000Z',
    )
  })

  it('handles DST zones on both sides of the change', () => {
    // New York: EST (UTC−5) in January, EDT (UTC−4) in July.
    expect(zonedTimeToUtc('2026-01-10', 12, 'America/New_York').toISOString()).toBe(
      '2026-01-10T17:00:00.000Z',
    )
    expect(zonedTimeToUtc('2026-07-10', 12, 'America/New_York').toISOString()).toBe(
      '2026-07-10T16:00:00.000Z',
    )
  })

  it('accepts fractional hours', () => {
    expect(zonedTimeToUtc('2026-12-14', 22.5, 'UTC').toISOString()).toBe('2026-12-14T22:30:00.000Z')
  })
})

describe('localDateString', () => {
  it('returns the calendar date in the given zone', () => {
    const t = new Date('2026-12-13T18:00:00Z') // 01:00 on the 14th in Vietnam
    expect(localDateString(t, 'Asia/Ho_Chi_Minh')).toBe('2026-12-14')
    expect(localDateString(t, 'UTC')).toBe('2026-12-13')
  })
})

describe('addDays', () => {
  it('rolls over months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
})
