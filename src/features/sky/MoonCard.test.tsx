// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { MoonCard } from './MoonCard'
import { mockMoon, mockNight } from '@/test/mocks'

const tz = 'Asia/Ho_Chi_Minh'

describe('MoonCard', () => {
  it('draws the moon phase', () => {
    render(<MoonCard night={mockNight} moon={mockMoon} timeZone={tz} />)
    expect(screen.getByRole('img', { name: 'Trăng lưỡi liềm đầu tháng, sáng 27%' })).toBeInTheDocument()
    expect(screen.getByText(/Nên ngắm sau 21:50/)).toBeInTheDocument()
    expect(screen.getByText(/Mọc 10:00, lặn 21:50/)).toBeInTheDocument()
  })
})
