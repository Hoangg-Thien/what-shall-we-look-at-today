// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { IssCard } from './IssCard'

const tz = 'Asia/Ho_Chi_Minh'

describe('IssCard', () => {
  const pass = {
    start: new Date('2026-12-14T12:12:00Z'),
    startAzimuth: 315,
    end: new Date('2026-12-14T12:18:00Z'),
    endAzimuth: 135,
    peak: { time: new Date('2026-12-14T12:15:00Z'), altitude: 67.4, azimuth: 40 },
  }

  it('lists tonight’s passes with where to look', () => {
    render(<IssCard info={{ tonight: [pass], next: null }} timeZone={tz} />)
    expect(screen.getByText('19:12–19:18')).toBeInTheDocument()
    expect(screen.getByText('Hiện ở hướng Tây Bắc, cao nhất 67° lúc 19:15, mất ở hướng Đông Nam.')).toBeInTheDocument()
  })

  it('points to the next pass when there is none tonight', () => {
    const next = { ...pass, start: new Date('2026-12-22T22:05:00Z'), peak: { ...pass.peak, altitude: 45 } }
    render(<IssCard info={{ tonight: [], next }} timeZone={tz} />)
    expect(screen.getByText('Đêm nay không có lượt nào nhìn thấy được.')).toBeInTheDocument()
    expect(screen.getByText('Lần tới: T4, 23/12 lúc 05:05, cao nhất 45°.')).toBeInTheDocument()
  })

  it('says so when no pass is visible within a week', () => {
    render(<IssCard info={{ tonight: [], next: null }} timeZone={tz} />)
    expect(screen.getByText('7 ngày tới chưa có lượt nào nhìn thấy được.')).toBeInTheDocument()
  })
})
