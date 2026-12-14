# AGENTS.md

Guide for coding agents (Codex, Claude) working in this repo. Read it before
changing anything. The product plan is in `PLAN.md`.

## What this is

"Tối nay ngắm gì?" — a static web app that answers *what can I see in the sky
tonight, from where I am, and will it be clear?* Everything runs in the browser;
there is no backend. Deployed to GitHub Pages.

Stack: Vite 8, React 19, TypeScript (strict), Tailwind 3, Vitest, ESLint. npm.

## Commands

```bash
npm install
npm run dev        # local dev server
npm test           # vitest run (all tests)
npm run lint       # eslint, must be clean
npm run build      # tsc --noEmit && vite build, must pass
```

Before opening a PR, `npm test && npm run lint && npm run build` must all pass.

## Rules

- **UI text is Vietnamese.** Code, identifiers and comments are English.
- **Shared types live in `src/lib/types.ts`.** Produce and consume those shapes.
  Do not redefine them locally. If a type must change, change it there and say
  so in the PR description.
- **`src/lib/**` is pure TypeScript.** No React, no DOM access except where a
  function's job is a browser API (geolocation, localStorage, fetch), and then
  take the dependency as a parameter with a default so tests can inject it.
- **Instants are `Date`, calendar dates are `YYYY-MM-DD` strings** in the
  location's time zone. Convert with `src/lib/time.ts`; format with
  `src/lib/format.ts`. Never use `Date#getHours()`/`toLocaleString()` without an
  explicit `timeZone` — the device zone may differ from the location's.
- **Colour tokens only.** Use the Tailwind colours in `tailwind.config.js`
  (`night`, `panel`, `raised`, `line`, `ink`, `muted`, `faint`, `accent`,
  `glow`, `cloud`) and the `--aqi-*` variables. They are CSS variables with two
  themes in `src/styles/index.css`: night blue (default) and red mode
  (`data-theme="red"` on `<html>`), which must stay all-red. A raw colour
  breaks red mode.
- **Mobile first.** Design for 360 px wide, then widen.
- Tests sit next to the code: `foo.ts` → `foo.test.ts`. Component tests use
  `// @vitest-environment jsdom` at the top of the file.
- No network calls in tests: inject a fake `fetch`.
- No new runtime dependencies without a reason in the PR.

## Module map and contracts

| Path | Owns | Public API |
|---|---|---|
| `src/lib/types.ts` | shared shapes | see file |
| `src/lib/time.ts` | time-zone maths | `zonedTimeToUtc`, `localDateString`, `addDays`, `deviceTimeZone` |
| `src/lib/format.ts` | display strings | `azimuthToDirection`, `formatTime`, `formatDate`, `formatAltitude`, `formatMagnitude`, `formatPercent` |
| `src/lib/mocks.ts` | sample data for UI work | `mockLocation`, `mockNight`, `mockPlanets`, `mockMoon`, `mockEvents`, `mockCloudForecast` |
| `src/lib/astro/sky.ts` | tonight's sky | `getNightWindow(location, date: string): NightWindow`<br>`getPlanetsTonight(location, night): PlanetVisibility[]`<br>`getMoonInfo(location, night): MoonInfo` |
| `src/lib/astro/events.ts` | upcoming events | `getUpcomingEvents(location, from: Date, days = 60): SkyEvent[]` (sorted by time) |
| `src/lib/astro/meteors.ts` + `data/meteor-showers.json` | meteor showers | `getMeteorShowerEvents(from: Date, to: Date): MeteorShowerEvent[]` |
| `src/lib/weather/openMeteo.ts` | cloud forecast | `fetchCloudForecast(location, night, fetchImpl = fetch): Promise<CloudForecast>`<br>`clarityScore(hour): number`<br>`findBestWindow(hours): ViewingWindow \| null` |
| `src/lib/weather/airQuality.ts` | air quality | `fetchAirQuality(location, night, fetchImpl = fetch): Promise<AirQuality>`<br>`aqiLevel(usAqi)` |
| `src/lib/summary.ts` | plain-language verdicts | `summarizeTonight`, `cloudVerdict`, `tonightDate`, `upInterval` |
| `src/lib/location/*` | where the user is | `PRESET_LOCATIONS`, `getCurrentLocation()`, `searchPlaces(query, near?, fetchImpl)`, `placeToLocation(place, fetchImpl)`, `reverseGeocode(lat, lon, fetchImpl)`, `loadSavedLocation()`, `saveLocation(location)` |
| `src/components/*` | UI pieces | `LocationPicker`, `RedModeToggle`, `TonightSummary`, `CloudTimeline` (cloud card), `AirQualityCard`, `VisibilityTimeline`, `PlanetCard`, `MoonCard`, `EventList` |
| `src/App.tsx` | wiring | — |

Astronomy comes from `astronomy-engine`. Clouds and air quality come from
Open-Meteo (free, no key): `api.open-meteo.com/v1/forecast` and
`air-quality-api.open-meteo.com/v1/air-quality`. Place search and reverse
geocoding use Photon (`photon.komoot.io`, OpenStreetMap data, fair use: keep
the 400 ms debounce); a chosen point's time zone and elevation come from the
Open-Meteo forecast endpoint.

## Accuracy targets

Rise/set times within ±2 min and altitudes within ±0.5° of Stellarium or
timeanddate.com. Tests pin known reference values.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`: lint, test, build with
`VITE_BASE=/<repo-name>/`, publish to GitHub Pages. Pull requests run
`.github/workflows/ci.yml` (lint, test, build).
