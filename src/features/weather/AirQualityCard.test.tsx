// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { AirQualityCard } from './AirQualityCard'
import { mockAirQuality } from '@/test/mocks'

const tz = 'Asia/Ho_Chi_Minh'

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
