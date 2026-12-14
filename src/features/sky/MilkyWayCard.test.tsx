// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { MilkyWayCard } from './MilkyWayCard'

const tz = 'Asia/Ho_Chi_Minh'

describe('MilkyWayCard', () => {
  const t = (iso: string) => new Date(iso)
  const peak = { time: t('2026-07-15T12:45:00Z'), altitude: 50.2, azimuth: 180 }

  it('gives the window, the peak and the moon-free stretch', () => {
    render(
      <MilkyWayCard
        info={{
          window: { start: t('2026-07-15T12:00:00Z'), end: t('2026-07-15T17:30:00Z') },
          peak,
          moonFree: { start: t('2026-07-15T14:00:00Z'), end: t('2026-07-15T17:30:00Z') },
          nextVisibleDate: null,
        }}
        timeZone={tz}
      />,
    )
    expect(screen.getByText('19:00–00:30')).toBeInTheDocument()
    expect(screen.getByText(/Cao nhất 50° hướng Nam lúc 19:45/)).toBeInTheDocument()
    expect(screen.getByText(/Từ 21:00 đến 00:30, trăng không làm lóa/)).toBeInTheDocument()
  })

  it('says when it comes back if it cannot be seen', () => {
    render(<MilkyWayCard info={{ window: null, peak, moonFree: null, nextVisibleDate: '2027-02-05' }} timeZone={tz} />)
    expect(screen.getByText('Không thấy đêm nay')).toBeInTheDocument()
    expect(screen.getByText(/Thấy lại từ đêm T6, 05\/02/)).toBeInTheDocument()
  })
})
