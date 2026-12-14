import { getMeteorShowerEvents } from './meteors'
import { localDateString } from '@/lib/time'

describe('getMeteorShowerEvents', () => {
  it('puts the Geminids 2026 peak on 13–14 December, Vietnam time', () => {
    const events = getMeteorShowerEvents(new Date('2026-12-01T00:00:00Z'), new Date('2026-12-31T00:00:00Z'))
    const gem = events.find((e) => e.showerId === 'geminids')!
    expect(gem).toBeDefined()
    expect(['2026-12-13', '2026-12-14']).toContain(localDateString(gem.time, 'Asia/Ho_Chi_Minh'))
    expect(gem.zhr).toBe(150)
    expect(gem.title).toContain('Song Tử')
    expect(gem.radiant).toEqual({ ra: 7.47, dec: 33 })
  })

  it('reports how bright the Moon is at the peak', () => {
    const [gem] = getMeteorShowerEvents(new Date('2026-12-10T00:00:00Z'), new Date('2026-12-16T00:00:00Z'))
    // Five days after new moon: a thin crescent, good for meteors.
    expect(gem.moonIllumination).toBeGreaterThan(0.1)
    expect(gem.moonIllumination).toBeLessThan(0.35)
    expect(gem.description).toMatch(/trăng/i)
  })

  it('puts the Perseids on 12–13 August every year', () => {
    for (const year of [2026, 2027, 2028]) {
      const [per] = getMeteorShowerEvents(new Date(`${year}-08-01T00:00:00Z`), new Date(`${year}-08-31T00:00:00Z`))
      expect(per.showerId).toBe('perseids')
      expect(['12', '13']).toContain(per.time.toISOString().slice(8, 10))
    }
  })

  it('handles a range that crosses the new year and keeps time order', () => {
    const events = getMeteorShowerEvents(new Date('2026-12-01T00:00:00Z'), new Date('2027-01-31T00:00:00Z'))
    expect(events.map((e) => e.showerId)).toEqual(['geminids', 'ursids', 'quadrantids'])
    expect(new Set(events.map((e) => e.id)).size).toBe(events.length)
  })
})
