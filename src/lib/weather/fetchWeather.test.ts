// @vitest-environment jsdom
import { fetchWeather } from './fetchWeather'

it('only reuses hourly data for the same forecast when offline', async () => {
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=11'
  const hourly = { time: [100] }
  const online = async () => Response.json({ hourly, current: { time: 100 } })
  const offline = async () => { throw new Error('offline') }
  expect(await (await fetchWeather(url, online)).json()).toHaveProperty('current')
  expect(await (await fetchWeather(url, offline)).json()).toEqual({ hourly })
  await expect(fetchWeather(url + '2', offline)).rejects.toThrow('offline')
})
