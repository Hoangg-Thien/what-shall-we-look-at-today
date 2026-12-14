import { useMemo, useState } from 'react'
import { EventList } from '@/features/events/EventList'
import { getUpcomingEvents } from '@/features/events/events'
import { DEFAULT_LOCATION, loadFavorites, loadSavedLocation, saveLocation } from '@/features/location'
import { LocationPicker } from '@/features/location/LocationPicker'
import { NightPlanner } from '@/features/planner/NightPlanner'
import { TonightSummary } from '@/features/planner/TonightSummary'
import { forecastNights } from '@/features/planner/planner'
import { ShareButton } from '@/features/sharing/ShareButton'
import { encodeShare, decodeShare } from '@/features/sharing/shareLink'
import { IssCard } from '@/features/sky/IssCard'
import { MilkyWayCard } from '@/features/sky/MilkyWayCard'
import { MoonCard } from '@/features/sky/MoonCard'
import { HiddenPlanets, PlanetCard } from '@/features/sky/PlanetCard'
import { VisibilityTimeline } from '@/features/sky/VisibilityTimeline'
import { fetchIssTle, getIssInfo } from '@/features/sky/iss'
import { getMilkyWay } from '@/features/sky/milkyWay'
import { getMoonInfo, getNightWindow, getPlanetsTonight } from '@/features/sky/sky'
import { AirQualityCard } from '@/features/weather/AirQualityCard'
import { CloudTimeline } from '@/features/weather/CloudTimeline'
import { fetchAirQuality } from '@/features/weather/airQuality'
import { useKeyedAsync } from '@/hooks/useKeyedAsync'
import { formatDate } from '@/lib/format'
import { summarizeTonight, tonightDate } from '@/lib/summary'
import { addDays, zonedTimeToUtc } from '@/lib/time'
import type { Location } from '@/lib/types'

/** Drop the shared-link query once the user changes the view, so a reload shows what they chose. */
function clearShareQuery() {
  if (window.location.search) window.history.replaceState(null, '', window.location.pathname)
}

export default function App() {
  const [shared] = useState(() => decodeShare(window.location.search))
  const [location, setLocation] = useState<Location>(() => shared.location ?? loadSavedLocation() ?? DEFAULT_LOCATION)
  const [favorites, setFavorites] = useState(loadFavorites)
  const [now] = useState(() => new Date())
  const [date, setDate] = useState(() => shared.date ?? tonightDate(now, location.timezone))
  const tz = location.timezone
  const tonight = tonightDate(now, tz)
  const isTonight = date === tonight

  const sky = useMemo(() => {
    const night = getNightWindow(location, date)
    return { night, planets: getPlanetsTonight(location, night), moon: getMoonInfo(location, night) }
  }, [location, date])

  const events = useMemo(() => getUpcomingEvents(location, zonedTimeToUtc(date, 0, tz)), [location, date, tz])

  const site = JSON.stringify([location.latitude, location.longitude, location.elevation, tz])
  const placeKey = site + date
  const week = useKeyedAsync(site + tonight, () => forecastNights(location, tonight, 7))
  const inWeek = date >= tonight && date <= addDays(tonight, 6)
  const extra = useKeyedAsync(inWeek ? '' : placeKey, async () =>
    inWeek ? null : (await forecastNights(location, date, 1, fetch))[0])
  const selected = inWeek ? week.value?.find((day) => day.date === date) ?? null : extra.value
  const hours = selected?.forecast.hours
  const milkyWay = useMemo(() => getMilkyWay(location, sky.night, hours), [location, sky.night, hours])
  const clouds = inWeek ? week : extra
  const air = useKeyedAsync(`air:${placeKey}`, () => fetchAirQuality(location, sky.night))
  const iss = useKeyedAsync(`iss:${placeKey}`, async () => getIssInfo(await fetchIssTle(), location, sky.night))

  const summary = summarizeTonight({ ...sky, forecast: selected?.forecast ?? null, timeZone: tz, events })
  // "Now" for the chosen night: the real time tonight, else that evening.
  const reference = isTonight ? now : zonedTimeToUtc(date, 18, tz)
  const visible = sky.planets.filter((p) => p.visible)
  const hidden = sky.planets.filter((p) => !p.visible)

  const changeLocation = (l: Location) => {
    setLocation(l)
    saveLocation(l)
    clearShareQuery()
  }
  const changeDate = (d: string) => {
    setDate(d)
    clearShareQuery()
  }

  const shareUrl = `${window.location.origin}${window.location.pathname}?${encodeShare(location, date)}`
  const nightName = isTonight ? 'Tối nay' : `Đêm ${formatDate(zonedTimeToUtc(date, 12, tz), tz)}`
  const shareText = `${nightName} ở ${location.name}: ${summary.headline.toLowerCase()}.`

  return (
    <div className="mx-auto max-w-3xl px-5 pb-16 pt-8 sm:px-8">
      <header className="relative flex items-start justify-between gap-3">
        <LocationPicker favorites={favorites} location={location} onChange={changeLocation} />
        <div className="flex shrink-0 flex-col items-end gap-2">
          <ShareButton url={shareUrl} title="Tối nay ngắm gì?" text={shareText} />
          <label className="flex items-center gap-2">
            <span className="text-sm text-muted">Đêm</span>
            <input
              type="date"
              value={date}
              onChange={(e) => e.target.value && changeDate(e.target.value)}
              className="w-[8.5rem] rounded-lg border border-line bg-panel px-2 py-1 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>
        </div>
      </header>

      <main className="mt-8 space-y-10">
        <TonightSummary summary={summary} night={sky.night} timeZone={tz} pending={clouds.loading} />

        <NightPlanner location={location} date={date} selected={selected} week={week.value} error={week.error}
          favorites={favorites} onFavorites={setFavorites} onLocation={changeLocation} onDate={changeDate} />

        <div className="grid gap-4 sm:grid-cols-5">
          <div className="sm:col-span-3">
            <CloudTimeline forecast={selected?.forecast ?? null} loading={clouds.loading} error={clouds.error} timeZone={tz} showCurrent={isTonight} />
          </div>
          <div className="sm:col-span-2">
            <AirQualityCard air={air.value} loading={air.loading} error={air.error} timeZone={tz} showCurrent={isTonight} />
          </div>
        </div>

        <VisibilityTimeline night={sky.night} moon={sky.moon} planets={sky.planets} milkyWay={milkyWay} timeZone={tz} now={now} />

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

        <div className="grid gap-4 sm:grid-cols-2">
          <MoonCard night={sky.night} moon={sky.moon} timeZone={tz} />
          <MilkyWayCard dark={sky.night.isAstronomicallyDark} loading={clouds.loading} info={milkyWay} timeZone={tz} />
          <div className="sm:col-span-2">
            <IssCard info={iss.value} loading={iss.loading} error={iss.error} timeZone={tz} />
          </div>
        </div>

        <EventList events={events} timeZone={tz} now={reference} night={sky.night} nightLabel={isTonight ? 'Đêm nay' : 'Đêm đang xem'} />
      </main>

      <footer className="mt-16 border-t border-line pt-4 text-sm text-faint">
        Giờ theo múi giờ {tz}. Thiên văn tính bằng astronomy-engine; quỹ đạo ISS từ CelesTrak, tính bằng
        satellite.js; mây và không khí từ Open-Meteo; địa điểm từ OpenStreetMap (Photon).
      </footer>
    </div>
  )
}
