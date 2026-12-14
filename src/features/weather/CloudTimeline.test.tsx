// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { CloudTimeline } from './CloudTimeline'
import { mockCloudForecast } from '@/test/mocks'

const tz = 'Asia/Ho_Chi_Minh'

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
