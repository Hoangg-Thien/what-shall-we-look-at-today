import { useMemo, useState } from 'react'
import { CloudTimeline } from './components/CloudTimeline'
import { EventList } from './components/EventList'
import { LocationPicker } from './components/LocationPicker'
import { MoonCard } from './components/MoonCard'
import { HiddenPlanets, PlanetCard } from './components/PlanetCard'
import { TonightSummary } from './components/TonightSummary'
import { useCloudForecast } from './hooks/useCloudForecast'
import { getUpcomingEvents } from './lib/astro/events'
import { getMoonInfo, getNightWindow, getPlanetsTonight } from './lib/astro/sky'
import { DEFAULT_LOCATION, loadSavedLocation, saveLocation } from './lib/location'
import { summarizeTonight, tonightDate } from './lib/summary'
import { zonedTimeToUtc } from './lib/time'
import type { Location } from './lib/types'

export default function App() {
  const [location, setLocation] = useState<Location>(() => loadSavedLocation() ?? DEFAULT_LOCATION)
  const [now] = useState(() => new Date())
  const [date, setDate] = useState(() => tonightDate(now, location.timezone))
  const tz = location.timezone

  const sky = useMemo(() => {
    const night = getNightWindow(location, date)
    return { night, planets: getPlanetsTonight(location, night), moon: getMoonInfo(location, night) }
  }, [location, date])

  const events = useMemo(() => getUpcomingEvents(location, zonedTimeToUtc(date, 0, tz)), [location, date, tz])
  const { forecast, error, loading } = useCloudForecast(location, sky.night)
  const summary = summarizeTonight({ ...sky, forecast, timeZone: tz })

  // "Now" for the chosen night: the real time tonight, else that evening.
  const reference = date === tonightDate(now, tz) ? now : zonedTimeToUtc(date, 18, tz)

  const visible = sky.planets.filter((p) => p.visible)
  const hidden = sky.planets.filter((p) => !p.visible)

  const changeLocation = (l: Location) => {
    setLocation(l)
    saveLocation(l)
  }

  return (
    <div className="mx-auto max-w-2xl px-5 pb-16 pt-5 sm:px-8">
      <header className="relative flex items-start justify-between gap-4">
        <LocationPicker location={location} onChange={changeLocation} />
        <label className="shrink-0 text-right">
          <span className="block text-sm text-muted">Đêm</span>
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="mt-1 w-[8.5rem] rounded-lg border border-line bg-panel px-2 py-1.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </label>
      </header>

      <main className="mt-8 space-y-12">
        <TonightSummary summary={summary} night={sky.night} timeZone={tz} pending={loading} />

        <CloudTimeline
          night={sky.night}
          forecast={forecast}
          forecastLoading={loading}
          forecastError={error}
          moon={sky.moon}
          planets={sky.planets}
          timeZone={tz}
          now={now}
        />

        <section aria-labelledby="planets-title">
          <h2 id="planets-title" className="font-display text-2xl text-ink">
            Hành tinh
          </h2>
          <div className="mt-2">
            {visible.map((p) => (
              <PlanetCard key={p.id} planet={p} timeZone={tz} />
            ))}
            <HiddenPlanets planets={hidden} />
          </div>
        </section>

        <MoonCard moon={sky.moon} timeZone={tz} />

        <EventList events={events} timeZone={tz} now={reference} />
      </main>

      <footer className="mt-16 border-t border-line pt-4 text-sm text-faint">
        Giờ theo múi giờ {tz}. Vị trí thiên thể tính bằng astronomy-engine, dự báo mây từ Open-Meteo.
      </footer>
    </div>
  )
}
