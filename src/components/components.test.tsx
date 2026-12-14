// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { AirQualityCard } from './AirQualityCard'
import { CloudTimeline } from './CloudTimeline'
import { VisibilityTimeline } from './VisibilityTimeline'
import { EventList } from './EventList'
import { LocationPicker } from './LocationPicker'
import { MoonCard } from './MoonCard'
import { IssCard } from './IssCard'
import { MilkyWayCard } from './MilkyWayCard'
import { PlanetCard } from './PlanetCard'
import { ShareButton } from './ShareButton'
import { TonightSummary } from './TonightSummary'
import { mockAirQuality, mockCloudForecast, mockEvents, mockLocation, mockMoon, mockNight, mockPlanets } from '../lib/mocks'
import { summarizeTonight } from '../lib/summary'
import type { Location } from '../lib/types'

const tz = 'Asia/Ho_Chi_Minh'

describe('TonightSummary', () => {
  it('shows the headline and the night’s key times', () => {
    const summary = summarizeTonight({ night: mockNight, planets: mockPlanets, moon: mockMoon, forecast: mockCloudForecast, timeZone: tz })
    render(<TonightSummary summary={summary} night={mockNight} timeZone={tz} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Trời quang từ 21:00 đến 01:00')
    expect(screen.getByText('17:33')).toBeInTheDocument()
    expect(screen.getByText('18:46–05:44')).toBeInTheDocument()
  })
})

describe('CloudTimeline', () => {
  it('leads with the night’s average cloud, a verdict and the clearest window', () => {
    render(<CloudTimeline forecast={mockCloudForecast} timeZone={tz} showCurrent />)
    // Mock hours average 480/11 ≈ 44% cloud.
    expect(screen.getByText('44%')).toBeInTheDocument()
    expect(screen.getByText('Ít mây')).toBeInTheDocument()
    expect(screen.getByText(/Quang nhất 21:00–01:00/)).toBeInTheDocument()
    expect(screen.getByText(/Bây giờ: mây 62%/)).toBeInTheDocument()
    // Mock rain chance peaks at 40% in the 03:00 hour.
    expect(screen.getByText(/Khả năng mưa cao nhất 40% lúc 03:00/)).toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: 'Mây theo giờ' })).getAllByRole('listitem')).toHaveLength(
      mockCloudForecast.hours.length,
    )
  })

  it('hides "now" for another night and explains a missing forecast', () => {
    const { rerender } = render(<CloudTimeline forecast={mockCloudForecast} timeZone={tz} />)
    expect(screen.queryByText(/Bây giờ/)).toBeNull()
    rerender(<CloudTimeline forecast={null} error="Dự báo mây chỉ có cho khoảng 2 tuần tới." timeZone={tz} />)
    expect(screen.getByText('Dự báo mây chỉ có cho khoảng 2 tuần tới.')).toBeInTheDocument()
  })
})

describe('AirQualityCard', () => {
  it('shows the AQI now with its level and the worst hour of the night', () => {
    render(<AirQualityCard air={mockAirQuality} timeZone={tz} showCurrent />)
    expect(screen.getByRole('heading', { name: 'Không khí bây giờ' })).toBeInTheDocument()
    expect(screen.getByText('60')).toBeInTheDocument()
    expect(screen.getByText('Trung bình')).toBeInTheDocument()
    expect(screen.getByText(/PM2.5 13 µg\/m³/)).toBeInTheDocument()
    expect(screen.getByText('Trong đêm tệ nhất AQI 74 lúc 22:00.')).toBeInTheDocument()
  })

  it('warns about haze only when fine dust is high', () => {
    const { rerender } = render(<AirQualityCard air={mockAirQuality} timeZone={tz} showCurrent />)
    expect(screen.queryByText(/trời mờ đục/)).toBeNull()
    const dusty = { ...mockAirQuality, current: { ...mockAirQuality.current!, pm25: 48 } }
    rerender(<AirQualityCard air={dusty} timeZone={tz} showCurrent />)
    expect(screen.getByText(/Bụi mịn cao làm trời mờ đục/)).toBeInTheDocument()
  })

  it('uses the night’s worst hour when the chosen night is not tonight', () => {
    render(<AirQualityCard air={mockAirQuality} timeZone={tz} />)
    expect(screen.getByRole('heading', { name: 'Không khí đêm đó' })).toBeInTheDocument()
    expect(screen.getByText('74')).toBeInTheDocument()
  })
})

describe('VisibilityTimeline', () => {
  it('draws a row for the Moon and each planet above the horizon', () => {
    render(<VisibilityTimeline night={mockNight} moon={mockMoon} planets={mockPlanets} timeZone={tz} />)
    expect(screen.getByRole('group', { name: 'Trăng ở trên trời' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Mộc ở trên trời' })).toBeInTheDocument()
  })
})

describe('PlanetCard and MoonCard', () => {
  it('describes where and when to look', () => {
    render(<PlanetCard planet={mockPlanets[0]} timeZone={tz} />)
    expect(screen.getByRole('heading', { name: 'Sao Mộc' })).toBeInTheDocument()
    expect(screen.getByText('72°')).toBeInTheDocument()
    expect(screen.getByText('hướng Nam, lúc 02:30')).toBeInTheDocument()
    expect(screen.getByText(/độ sáng −2.6/)).toBeInTheDocument()
  })

  it('labels a twilight planet', () => {
    const mercury = { ...mockPlanets[4], when: 'morning-twilight' as const, visible: true }
    render(<PlanetCard planet={mercury} timeZone={tz} />)
    expect(screen.getByText('Lúc chạng vạng sáng, trước bình minh')).toBeInTheDocument()
  })

  it('draws the moon phase', () => {
    render(<MoonCard night={mockNight} moon={mockMoon} timeZone={tz} />)
    expect(screen.getByRole('img', { name: 'Trăng lưỡi liềm đầu tháng, sáng 27%' })).toBeInTheDocument()
    expect(screen.getByText(/Nên ngắm sau 21:50/)).toBeInTheDocument()
    expect(screen.getByText(/Mọc 10:00, lặn 21:50/)).toBeInTheDocument()
  })
})

describe('EventList', () => {
  it('lists events with local dates and marks a shower that just peaked', () => {
    render(<EventList events={mockEvents} timeZone={tz} now={new Date('2026-12-14T15:00:00Z')} />)
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(mockEvents.length)
    const gem = items[0]
    expect(within(gem).getByText('Mưa sao băng Song Tử (Geminids)')).toBeInTheDocument()
    const link = within(gem).getByRole('link', { name: /Thêm vào Google Calendar/ }) as HTMLAnchorElement
    const calendar = new URL(link.href)
    expect(calendar.origin).toBe('https://calendar.google.com')
    expect(calendar.searchParams.get('text')).toBe(mockEvents[0].title)
    expect(calendar.searchParams.get('dates')).toBe('20261214T070000Z/20261214T073000Z')
    expect(calendar.searchParams.get('ctz')).toBe(tz)
    expect(within(gem).getByText('T2, 14/12')).toBeInTheDocument()
    expect(within(gem).getByText(/Vừa qua đỉnh/)).toBeInTheDocument()
    expect(within(items[1]).queryByText(/Vừa qua đỉnh/)).toBeNull()
  })

  it('tags events that fall on the night being viewed', () => {
    render(<EventList events={mockEvents} timeZone={tz} now={new Date('2026-12-14T05:00:00Z')} night={mockNight} nightLabel="Đêm nay" />)
    const items = screen.getAllByRole('listitem')
    expect(within(items[0]).getByText('Đêm nay')).toBeInTheDocument()
    expect(within(items[1]).queryByText('Đêm nay')).toBeNull()
  })
})

describe('LocationPicker', () => {
  it('opens, picks a preset city and closes', () => {
    const onChange = vi.fn()
    render(<LocationPicker location={mockLocation} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: /TP. Hồ Chí Minh/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Đà Lạt' }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ name: 'Đà Lạt' }))
    expect(screen.queryByRole('button', { name: 'Đà Lạt' })).toBeNull()
  })

  it('searches near the current place, resolves the pick and reports it', async () => {
    vi.useFakeTimers()
    const place = { name: 'Đồi chè Cầu Đất', detail: 'Lâm Đồng, Việt Nam', latitude: 11.88, longitude: 108.56, countryCode: 'VN' }
    const resolved: Location = { ...place, timezone: 'Asia/Ho_Chi_Minh', elevation: 1619, source: 'search' }
    const search = vi.fn(async () => [place])
    const resolve = vi.fn(async () => resolved)
    const onChange = vi.fn()
    render(<LocationPicker location={mockLocation} onChange={onChange} search={search} resolve={resolve} />)
    fireEvent.click(screen.getByRole('button', { name: /TP. Hồ Chí Minh/ }))
    fireEvent.change(screen.getByLabelText(/Tìm địa điểm cụ thể/), { target: { value: 'doi che cau dat' } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(450)
    })
    expect(search).toHaveBeenCalledTimes(1)
    expect(search).toHaveBeenCalledWith('doi che cau dat', { latitude: 10.7769, longitude: 106.7009 })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Đồi chè Cầu Đất/ }))
    })
    expect(resolve).toHaveBeenCalledWith(place)
    expect(onChange).toHaveBeenCalledWith(resolved)
    vi.useRealTimers()
  })

  it('shows a geolocation error', async () => {
    const locate = vi.fn(async () => {
      throw new Error('Bạn chưa cho phép truy cập vị trí.')
    })
    render(<LocationPicker location={mockLocation} onChange={vi.fn()} locate={locate} />)
    fireEvent.click(screen.getByRole('button', { name: /TP. Hồ Chí Minh/ }))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Dùng vị trí hiện tại (GPS)' }))
    })
    expect(screen.getByText('Bạn chưa cho phép truy cập vị trí.')).toBeInTheDocument()
  })
})

describe('ShareButton', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('uses the system share sheet when there is one', async () => {
    const share = vi.fn(async () => {})
    vi.stubGlobal('navigator', { ...navigator, share })
    render(<ShareButton url="https://x.test/?lat=1" title="Tối nay ngắm gì?" text="Đêm 14/12 ở Đà Lạt" />)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Chia sẻ' }))
    })
    expect(share).toHaveBeenCalledWith({ url: 'https://x.test/?lat=1', title: 'Tối nay ngắm gì?', text: 'Đêm 14/12 ở Đà Lạt' })
  })

  it('copies the link otherwise and says so', async () => {
    const writeText = vi.fn(async () => {})
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } })
    render(<ShareButton url="https://x.test/?lat=1" title="t" text="x" />)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Chia sẻ' }))
    })
    expect(writeText).toHaveBeenCalledWith('https://x.test/?lat=1')
    expect(screen.getByRole('status')).toHaveTextContent('Đã sao chép link')
  })
})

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
