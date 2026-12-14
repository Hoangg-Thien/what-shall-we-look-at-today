// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react'
import { LocationPicker } from './LocationPicker'
import { mockLocation } from '@/test/mocks'
import type { Location } from '@/lib/types'

describe('LocationPicker', () => {
  it('stays open for clicks inside and closes on an outside click without selecting', () => {
    const onChange = vi.fn()
    render(<LocationPicker location={mockLocation} onChange={onChange} />)
    const trigger = screen.getByRole('button', { name: /TP. Hồ Chí Minh/ })
    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('searchbox'))
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(document.body)
    expect(screen.queryByRole('searchbox')).toBeNull()
    expect(onChange).not.toHaveBeenCalled()
  })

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

  it('clears the search and refocuses the input without changing location', async () => {
    const onChange = vi.fn()
    const search = async () => [{ name: 'Cầu Đất', detail: 'Lâm Đồng', latitude: 11.88, longitude: 108.56 }]
    render(<LocationPicker location={mockLocation} onChange={onChange} search={search} />)
    fireEvent.click(screen.getByRole('button', { name: /TP. Hồ Chí Minh/ }))
    const input = screen.getByRole('searchbox')
    fireEvent.change(input, { target: { value: 'cau dat' } })
    expect(await screen.findByText('Cầu Đất')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Xóa tìm kiếm' }))
    expect(input).toHaveValue('')
    expect(input).toHaveFocus()
    expect(screen.queryByText('Cầu Đất')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Xóa tìm kiếm' })).toBeNull()
    expect(onChange).not.toHaveBeenCalled()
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
