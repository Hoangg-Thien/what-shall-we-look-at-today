import { litPath } from './moonShape'

describe('litPath', () => {
  it('draws a half disc at first quarter (straight terminator)', () => {
    expect(litPath(0.5, 10)).toBe('M 0 -10 A 10 10 0 0 1 0 10 A 0 10 0 0 1 0 -10 Z')
  })
  it('bulges the terminator toward the lit limb for a crescent', () => {
    expect(litPath(0.25, 10)).toBe('M 0 -10 A 10 10 0 0 1 0 10 A 5 10 0 0 0 0 -10 Z')
  })
  it('bulges it away for a gibbous moon, and fills the disc when full', () => {
    expect(litPath(0.75, 10)).toBe('M 0 -10 A 10 10 0 0 1 0 10 A 5 10 0 0 1 0 -10 Z')
    expect(litPath(1, 10)).toBe('M 0 -10 A 10 10 0 0 1 0 10 A 10 10 0 0 1 0 -10 Z')
  })
})
