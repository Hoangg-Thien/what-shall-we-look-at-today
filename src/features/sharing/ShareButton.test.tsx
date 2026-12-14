// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react'
import { ShareButton } from './ShareButton'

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
