import { useMemo, useState } from 'react'
import { AirQualityCard } from './components/AirQualityCard'
import { CloudTimeline } from './components/CloudTimeline'
import { EventList } from './components/EventList'
import { LocationPicker } from './components/LocationPicker'
import { MoonCard } from './components/MoonCard'
import { HiddenPlanets, PlanetCard } from './components/PlanetCard'
import { RedModeToggle } from './components/RedModeToggle'
import { TonightSummary } from './components/TonightSummary'
import { VisibilityTimeline } from './components/VisibilityTimeline'
import { useKeyedAsync } from './hooks/useKeyedAsync'
import { useRedMode } from './hooks/useRedMode'
import { getUpcomingEvents } from './lib/astro/events'
import { getMoonInfo, getNightWindow, getPlanetsTonight } from './lib/astro/sky'
import { DEFAULT_LOCATION, loadSavedLocation, saveLocation } from './lib/location'
import { summarizeTonight, tonightDate } from './lib/summary'
import { zonedTimeToUtc } from './lib/time'
import type { Location } from './lib/types'
import { fetchAirQuality } from './lib/weather/airQuality'
import { fetchCloudForecast } from './lib/weather/openMeteo'

export default function App() {
  const [location, setLocation] = useState<Location>(() => loadSavedLocation() ?? DEFAULT_LOCATION)
  const [now] = useState(() => new Date())
  const [date, setDate] = useState(() => tonightDate(now, location.timezone))
  const [redMode, toggleRedMode] = useRedMode()
  const tz = location.timezone
  const isTonight = date === tonightDate(now, tz)

  const sky = useMemo(() => {
    const night = getNightWindow(location, date)
    return { night, planets: getPlanetsTonight(location, night), moon: getMoonInfo(location, night) }
  }, [location, date])

  const events = useMemo(() => getUpcomingEvents(location, zonedTimeToUtc(date, 0, tz)), [location, date, tz])

  const placeKey = `${location.latitude},${location.longitude},${date}`
  const clouds = useKeyedAsync(`clouds:${placeKey}`, () => fetchCloudForecast(location, sky.night))
  const air = useKeyedAsync(`air:${placeKey}`, () => fetchAirQuality(location, sky.night))

  const summary = summarizeTonight({ ...sky, forecast: clouds.value, timeZone: tz })
  // "Now" for the chosen night: the real time tonight, else that evening.
  const reference = isTonight ? now : zonedTimeToUtc(date, 18, tz)
  const visible = sky.planets.filter((p) => p.visible)
  const hidden = sky.planets.filter((p) => !p.visible)

  const changeLocation = (l: Location) => {
    setLocation(l)
    saveLocation(l)
  }

  return (
    <div className="mx-auto max-w-3xl px-5 pb-16 pt-5 sm:px-8">
      <header className="relative flex items-start justify-between gap-3">
        <LocationPicker location={location} onChange={changeLocation} />
        <div className="flex shrink-0 flex-col items-end gap-2">
          <RedModeToggle on={redMode} onToggle={toggleRedMode} />
          <label className="flex items-center gap-2">
            <span className="text-sm text-muted">Đêm</span>
            <input
              type="date"
              value={date}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              className="w-[8.5rem] rounded-lg border border-line bg-panel px-2 py-1 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>
        </div>
      </header>

      <main className="mt-8 space-y-10">
        <TonightSummary summary={summary} night={sky.night} timeZone={tz} pending={clouds.loading} />

        <div className="grid gap-4 sm:grid-cols-5">
          <div className="sm:col-span-3">
            <CloudTimeline forecast={clouds.value} loading={clouds.loading} error={clouds.error} timeZone={tz} showCurrent={isTonight} />
          </div>
          <div className="sm:col-span-2">
            <AirQualityCard air={air.value} loading={air.loading} error={air.error} timeZone={tz} showCurrent={isTonight} />
          </div>
        </div>

        <VisibilityTimeline night={sky.night} moon={sky.moon} planets={sky.planets} timeZone={tz} now={now} />

        <section aria-labelledby="planets-title">
          <h2 id="planets-title" className="font-display text-2xl text-ink">
            Hành tinh
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {visible.map((p) => (
              <PlanetCard key={p.id} planet={p} timeZone={tz} />
            ))}
          </div>
          <div className="mt-3">
            <HiddenPlanets planets={hidden} />
          </div>
        </section>

        <MoonCard moon={sky.moon} timeZone={tz} />

        <EventList events={events} timeZone={tz} now={reference} />
      </main>

      <footer className="mt-16 border-t border-line pt-4 text-sm text-faint">
        Giờ theo múi giờ {tz}. Thiên văn tính bằng astronomy-engine; mây và không khí từ Open-Meteo; địa điểm từ
        OpenStreetMap (Photon).
      </footer>
    </div>
  )
}
