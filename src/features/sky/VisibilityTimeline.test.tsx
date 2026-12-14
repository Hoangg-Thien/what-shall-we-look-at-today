// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { VisibilityTimeline } from './VisibilityTimeline'
import { mockMoon, mockNight, mockPlanets } from '@/test/mocks'

const tz = 'Asia/Ho_Chi_Minh'

describe('VisibilityTimeline', () => {
  it('draws a row for the Moon and each planet above the horizon', () => {
    render(<VisibilityTimeline night={mockNight} moon={mockMoon} planets={mockPlanets} timeZone={tz} />)
    expect(screen.getByRole('group', { name: 'Trăng ở trên trời' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Mộc ở trên trời' })).toBeInTheDocument()
  })
})
