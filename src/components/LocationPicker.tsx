import { useEffect, useId, useState } from 'react'
import { PRESET_LOCATIONS, getCurrentLocation, searchLocations } from '../lib/location'
import type { Location } from '../lib/types'

interface Props {
  location: Location
  onChange: (location: Location) => void
  /** Injected in tests. */
  search?: typeof searchLocations
  locate?: () => Promise<Location>
}

const sameplace = (a: Location, b: Location) => a.latitude === b.latitude && a.longitude === b.longitude

export function LocationPicker({ location, onChange, search = searchLocations, locate = () => getCurrentLocation() }: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<{ query: string; results: Location[]; error?: string } | null>(null)
  const [gps, setGps] = useState<{ busy: boolean; error?: string }>({ busy: false })
  const panelId = useId()

  const trimmed = query.trim()
  useEffect(() => {
    if (trimmed.length < 2) return
    let cancelled = false
    const timer = setTimeout(() => {
      search(trimmed).then(
        (results) => !cancelled && setFound({ query: trimmed, results }),
        (e: Error) => !cancelled && setFound({ query: trimmed, results: [], error: e.message }),
      )
    }, 350)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [trimmed, search])

  const choose = (l: Location) => {
    onChange(l)
    setOpen(false)
    setQuery('')
    setFound(null)
  }

  const useGps = () => {
    setGps({ busy: true })
    locate().then(
      (l) => {
        setGps({ busy: false })
        choose(l)
      },
      (e: Error) => setGps({ busy: false, error: e.message }),
    )
  }

  const searching = trimmed.length >= 2 && found?.query !== trimmed
  const results = trimmed.length >= 2 && found?.query === trimmed ? found : null

  return (
    <div className="min-w-0 flex-1">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="group -mx-2 flex max-w-full flex-col items-start rounded-lg px-2 py-1 text-left hover:bg-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span className="text-sm text-muted">Ngắm từ</span>
        <span className="flex max-w-full items-center gap-1.5 text-lg font-medium leading-snug text-ink">
          <span>{location.name}</span>
          <svg aria-hidden viewBox="0 0 12 12" className={`h-3 w-3 shrink-0 fill-muted transition-transform ${open ? 'rotate-180' : ''}`}>
            <path d="M1.5 4 6 8.5 10.5 4z" />
          </svg>
        </span>
      </button>

      {open && (
        <div id={panelId} className="absolute inset-x-0 top-full z-20 mt-2 space-y-4 rounded-xl border border-line bg-panel p-4">
          <button
            type="button"
            onClick={useGps}
            disabled={gps.busy}
            className="w-full rounded-lg border border-line bg-raised px-3 py-2.5 text-left text-ink hover:border-faint disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            {gps.busy ? 'Đang lấy vị trí…' : 'Dùng vị trí hiện tại'}
          </button>
          {gps.error && <p className="text-sm text-glow">{gps.error}</p>}

          <div className="flex flex-wrap gap-2" role="group" aria-label="Thành phố có sẵn">
            {PRESET_LOCATIONS.map((l) => (
              <button
                key={l.name}
                type="button"
                onClick={() => choose(l)}
                aria-pressed={sameplace(l, location)}
                className="rounded-full border border-line px-3 py-1.5 text-sm text-muted hover:text-ink aria-pressed:border-accent aria-pressed:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                {l.name}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor={`${panelId}-q`} className="text-sm text-muted">
              Tìm nơi khác
            </label>
            <input
              id={`${panelId}-q`}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ví dụ: Mộc Châu"
              autoComplete="off"
              className="mt-1 w-full rounded-lg border border-line bg-night px-3 py-2.5 text-ink placeholder:text-faint focus:border-accent focus:outline-none"
            />
            {searching && <p className="mt-2 text-sm text-muted">Đang tìm…</p>}
            {results?.error && <p className="mt-2 text-sm text-glow">{results.error}</p>}
            {results && !results.error && results.results.length === 0 && (
              <p className="mt-2 text-sm text-muted">Không thấy “{trimmed}”. Thử viết không dấu hoặc tên tỉnh.</p>
            )}
            {results && results.results.length > 0 && (
              <ul className="mt-2 divide-y divide-line">
                {results.results.map((l, i) => (
                  <li key={`${l.latitude},${l.longitude},${i}`}>
                    <button
                      type="button"
                      onClick={() => choose(l)}
                      className="w-full py-2 text-left hover:bg-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <span className="block text-ink">{l.name}</span>
                      {l.detail && <span className="block text-sm text-muted">{l.detail}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
