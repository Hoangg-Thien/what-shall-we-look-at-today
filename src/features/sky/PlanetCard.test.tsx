// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { PlanetCard } from './PlanetCard'
import { mockPlanets } from '@/test/mocks'

const tz = 'Asia/Ho_Chi_Minh'

describe('PlanetCard', () => {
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
})
