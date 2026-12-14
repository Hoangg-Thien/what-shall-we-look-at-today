// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { CloudTimeline } from './CloudTimeline'
import { EventList } from './EventList'
import { LocationPicker } from './LocationPicker'
import { MoonCard } from './MoonCard'
import { PlanetCard } from './PlanetCard'
import { TonightSummary } from './TonightSummary'
import { mockCloudForecast, mockEvents, mockLocation, mockMoon, mockNight, mockPlanets } from '../lib/mocks'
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
  it('draws one bar per forecast hour and a row per body above the horizon', () => {
    render(<CloudTimeline night={mockNight} forecast={mockCloudForecast} moon={mockMoon} planets={mockPlanets} timeZone={tz} />)
    const clouds = screen.getByRole('group', { name: 'Độ quang đãng theo giờ' })
    expect(clouds.querySelectorAll('[title*="quang"]')).toHaveLength(mockCloudForecast.hours.length)
    expect(screen.getByRole('group', { name: 'Trăng ở trên trời' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Mộc ở trên trời' })).toBeInTheDocument()
    expect(screen.getByText(/Đẹp nhất 21:00–01:00/)).toBeInTheDocument()
  })

  it('explains a missing forecast', () => {
    render(
      <CloudTimeline night={mockNight} forecast={null} forecastError="Không có dự báo mây cho ngày này (lỗi 400)." moon={mockMoon} planets={[]} timeZone={tz} />,
    )
    expect(screen.getByText('Không có dự báo mây cho ngày này (lỗi 400).')).toBeInTheDocument()
  })
})

describe('PlanetCard and MoonCard', () => {
  it('describes where and when to look', () => {
    render(<PlanetCard planet={mockPlanets[0]} timeZone={tz} />)
    expect(screen.getByRole('heading', { name: 'Sao Mộc' })).toBeInTheDocument()
    expect(screen.getByText('Lên cao nhất 72° lúc 02:30, hướng Nam.')).toBeInTheDocument()
    expect(screen.getByText(/độ sáng −2.6/)).toBeInTheDocument()
  })

  it('draws the moon phase', () => {
    render(<MoonCard moon={mockMoon} timeZone={tz} />)
    expect(screen.getByRole('img', { name: 'Trăng lưỡi liềm đầu tháng, sáng 27%' })).toBeInTheDocument()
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
    expect(within(gem).getByText('T2, 14/12')).toBeInTheDocument()
    expect(within(gem).getByText(/Vừa qua đỉnh/)).toBeInTheDocument()
    expect(within(items[1]).queryByText(/Vừa qua đỉnh/)).toBeNull()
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

  it('searches after typing and picks a result', async () => {
    vi.useFakeTimers()
    const moc: Location = { ...mockLocation, name: 'Mộc Châu', detail: 'Sơn La, Việt Nam', source: 'search' }
    const search = vi.fn(async () => [moc])
    const onChange = vi.fn()
    render(<LocationPicker location={mockLocation} onChange={onChange} search={search} />)
    fireEvent.click(screen.getByRole('button', { name: /TP. Hồ Chí Minh/ }))
    fireEvent.change(screen.getByLabelText('Tìm nơi khác'), { target: { value: 'moc chau' } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400)
    })
    expect(search).toHaveBeenCalledWith('moc chau')
    fireEvent.click(screen.getByRole('button', { name: /Mộc Châu/ }))
    expect(onChange).toHaveBeenCalledWith(moc)
    vi.useRealTimers()
  })

  it('shows a geolocation error', async () => {
    const locate = vi.fn(async () => {
      throw new Error('Bạn chưa cho phép truy cập vị trí.')
    })
    render(<LocationPicker location={mockLocation} onChange={vi.fn()} locate={locate} />)
    fireEvent.click(screen.getByRole('button', { name: /TP. Hồ Chí Minh/ }))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Dùng vị trí hiện tại' }))
    })
    expect(screen.getByText('Bạn chưa cho phép truy cập vị trí.')).toBeInTheDocument()
  })
})
