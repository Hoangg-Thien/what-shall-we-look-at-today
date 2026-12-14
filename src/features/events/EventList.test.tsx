// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { EventList } from './EventList'
import { mockEvents, mockNight } from '@/test/mocks'

const tz = 'Asia/Ho_Chi_Minh'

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
