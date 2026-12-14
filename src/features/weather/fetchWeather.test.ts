// @vitest-environment jsdom
import { fetchWeather, weatherUpdate } from './fetchWeather'

it('only reuses hourly data for the same forecast when offline', async () => {
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=11'
  const hourly = { time: [100] }
  const online = async () => Response.json({ hourly, current: { time: 100 } })
  const offline = async () => { throw new Error('offline') }
  const before = Date.now()
  const live = await fetchWeather(url, online)
  expect(weatherUpdate(live).cached).toBe(false)
  expect(await live.json()).toHaveProperty('current')
  const after = Date.now()
  const saved = weatherUpdate(await fetchWeather(url, offline))
  expect(saved.cached).toBe(true)
  expect(saved.fetchedAt?.getTime()).toBeGreaterThanOrEqual(before)
  expect(saved.fetchedAt?.getTime()).toBeLessThanOrEqual(after)
  expect(await (await fetchWeather(url, offline)).json()).toEqual({ hourly })
  await expect(fetchWeather(url + '2', offline)).rejects.toThrow('offline')
})
