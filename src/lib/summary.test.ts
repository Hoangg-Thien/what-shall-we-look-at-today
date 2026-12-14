import { cloudVerdict, isDuringNight, summarizeTonight, tonightDate, upInterval } from './summary'
import { mockCloudForecast, mockEvents, mockMoon, mockNight, mockPlanets } from '@/test/mocks'

const tz = 'Asia/Ho_Chi_Minh'

describe('summarizeTonight', () => {
  it('leads with the clear window and names visible planets', () => {
    const s = summarizeTonight({ night: mockNight, planets: mockPlanets, moon: mockMoon, forecast: mockCloudForecast, timeZone: tz })
    expect(s.headline).toBe('Trời quang từ 21:00 đến 01:00')
    expect(s.planets).toBe('Thấy được Sao Kim, Sao Mộc, Sao Hỏa và Sao Thổ.')
    expect(s.moon).toBe('Trăng lưỡi liềm đầu tháng, sáng 27%, lặn lúc 21:50.')
  })

  it('says which planets are only seen in twilight', () => {
    const planets = mockPlanets.map((p) =>
      p.id === 'Mercury' ? { ...p, when: 'evening-twilight' as const, visible: true, magnitude: -0.4 } : p,
    )
    const s = summarizeTonight({ night: mockNight, planets, moon: mockMoon, forecast: mockCloudForecast, timeZone: tz })
    expect(s.planets).toBe('Thấy được Sao Kim, Sao Mộc, Sao Hỏa và Sao Thổ, thêm Sao Thủy lúc chạng vạng tối.')
  })

  it('says when the whole night is cloudy', () => {
    const cloudy = { hours: mockCloudForecast.hours.map((h) => ({ ...h, score: 20 })), bestWindow: null, current: null }
    const s = summarizeTonight({ night: mockNight, planets: mockPlanets, moon: mockMoon, forecast: cloudy, timeZone: tz })
    expect(s.headline).toBe('Nhiều mây cả đêm')
    expect(s.planets).toBe('Nếu mây tan, sẽ thấy Sao Kim, Sao Mộc, Sao Hỏa và Sao Thổ.')
  })

  it('falls back to the sky when there is no forecast', () => {
    const s = summarizeTonight({ night: mockNight, planets: [], moon: mockMoon, forecast: null, timeZone: tz })
    expect(s.headline).toBe('Trời tối từ 18:46 đến 05:44')
    expect(s.planets).toBe('Không có hành tinh nào lên cao trong lúc trời tối.')
  })

  it('warns about a bright moon that is up in the dark', () => {
    const bright = { ...mockMoon, illumination: 0.92, phaseName: 'Trăng gần tròn', set: null }
    const s = summarizeTonight({ night: mockNight, planets: mockPlanets, moon: bright, forecast: null, timeZone: tz })
    expect(s.moon).toBe('Trăng gần tròn, sáng 92%: sẽ lấn ánh các sao mờ.')
  })
})

describe('tonightDate', () => {
  it('uses today in the afternoon and evening', () => {
    expect(tonightDate(new Date('2026-12-14T13:00:00+07:00'), tz)).toBe('2026-12-14')
    expect(tonightDate(new Date('2026-12-14T23:30:00+07:00'), tz)).toBe('2026-12-14')
  })

  it('keeps last night until 06:00', () => {
    expect(tonightDate(new Date('2026-12-15T02:00:00+07:00'), tz)).toBe('2026-12-14')
    expect(tonightDate(new Date('2026-12-15T06:30:00+07:00'), tz)).toBe('2026-12-15')
  })
})

describe('upInterval', () => {
  const from = new Date('2026-12-14T10:00:00Z')
  const to = new Date('2026-12-15T00:00:00Z')

  it('clips rise and set to the range', () => {
    expect(upInterval(new Date('2026-12-14T03:00:00Z'), new Date('2026-12-14T14:50:00Z'), 30, from, to)).toEqual({
      start: from,
      end: new Date('2026-12-14T14:50:00Z'),
    })
  })

  it('handles a body that is up all night or never', () => {
    expect(upInterval(null, null, 40, from, to)).toEqual({ start: from, end: to })
    expect(upInterval(null, null, -5, from, to)).toBeNull()
  })

  it('handles a rise with no set in range', () => {
    expect(upInterval(new Date('2026-12-14T20:00:00Z'), new Date('2026-12-15T09:00:00Z'), 30, from, to)).toEqual({
      start: new Date('2026-12-14T20:00:00Z'),
      end: to,
    })
  })
})

describe('cloudVerdict', () => {
  const withCover = (covers: number[]) => ({
    ...mockCloudForecast,
    hours: mockCloudForecast.hours.slice(0, covers.length).map((h, i) => ({ ...h, cloudCover: covers[i] })),
  })

  it('averages cloud cover over the night and names it', () => {
    expect(cloudVerdict(withCover([0, 10, 20, 30]))).toMatchObject({ averageCloud: 15, label: 'Trời quang' })
    expect(cloudVerdict(withCover([30, 40]))).toMatchObject({ averageCloud: 35, label: 'Ít mây' })
    expect(cloudVerdict(withCover([50, 70]))).toMatchObject({ averageCloud: 60, label: 'Nhiều mây' })
    expect(cloudVerdict(withCover([90, 100]))).toMatchObject({ averageCloud: 95, label: 'Mây kín' })
  })

  it('reports the rainiest hour', () => {
    const fc = {
      ...mockCloudForecast,
      hours: mockCloudForecast.hours.map((h, i) => ({ ...h, precipitationProbability: i === 3 ? 70 : 10 })),
    }
    expect(cloudVerdict(fc)!.rain).toEqual({ probability: 70, time: mockCloudForecast.hours[3].time })
  })

  it('heads the summary with rain when it is likely', () => {
    const fc = {
      ...mockCloudForecast,
      bestWindow: null,
      hours: mockCloudForecast.hours.map((h) => ({ ...h, precipitationProbability: 65 })),
    }
    const s = summarizeTonight({ night: mockNight, planets: mockPlanets, moon: mockMoon, forecast: fc, timeZone: tz })
    expect(s.headline).toBe('Có thể mưa tối nay')
  })

  it('returns null without forecast hours', () => {
    expect(cloudVerdict(null)).toBeNull()
    expect(cloudVerdict({ hours: [], bestWindow: null, current: null })).toBeNull()
  })
})

describe('isDuringNight', () => {
  it('counts events from local noon of the night’s date to noon the next day', () => {
    // mockNight is 2026-12-14; Geminids peak 14:00 local on the 14th, Ursids on the 22nd.
    expect(isDuringNight(mockEvents[0], mockNight, tz)).toBe(true)
    expect(isDuringNight(mockEvents[1], mockNight, tz)).toBe(false)
    const lateMorning = { ...mockEvents[2], time: new Date('2026-12-15T11:30:00+07:00') }
    const afternoon = { ...mockEvents[2], time: new Date('2026-12-15T12:30:00+07:00') }
    expect(isDuringNight(lateMorning, mockNight, tz)).toBe(true)
    expect(isDuringNight(afternoon, mockNight, tz)).toBe(false)
  })
})

describe('summarizeTonight events', () => {
  it('mentions events that fall on the night', () => {
    const s = summarizeTonight({ night: mockNight, planets: mockPlanets, moon: mockMoon, forecast: mockCloudForecast, timeZone: tz, events: mockEvents })
    expect(s.events).toBe('Đêm nay: Mưa sao băng Song Tử (Geminids).')
  })

  it('says nothing when no event falls on the night', () => {
    const s = summarizeTonight({ night: mockNight, planets: mockPlanets, moon: mockMoon, forecast: null, timeZone: tz, events: mockEvents.slice(1) })
    expect(s.events).toBeNull()
  })
})
