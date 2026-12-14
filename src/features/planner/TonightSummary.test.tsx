// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { TonightSummary } from './TonightSummary'
import { mockCloudForecast, mockMoon, mockNight, mockPlanets } from '@/test/mocks'
import { summarizeTonight } from '@/lib/summary'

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
