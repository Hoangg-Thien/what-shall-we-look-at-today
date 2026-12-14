import { useEffect, useId, useRef, useState } from 'react'
import {
  PRESET_LOCATIONS,
  samePlace,
  getCurrentLocation,
  placeToLocation,
  reverseGeocode,
  searchPlaces,
  type Place,
} from '.'
import type { Location } from '@/lib/types'

interface Props {
  location: Location
  onChange: (location: Location) => void
  favorites?: Location[]
  /** Injected in tests. */
  search?: (query: string, near: { latitude: number; longitude: number }) => Promise<Place[]>
  resolve?: (place: Place) => Promise<Location>
  locate?: () => Promise<Location>
}

/** GPS fix, then name it after its ward or district when we can. */
async function locateAndName(): Promise<Location> {
  const loc = await getCurrentLocation()
  const named = await reverseGeocode(loc.latitude, loc.longitude)
  return named ? { ...loc, name: named.name, detail: named.detail } : loc
}

// Module-level defaults: stable identities, so the search effect does not re-run every render.
const defaultSearch = (q: string, near: { latitude: number; longitude: number }) => searchPlaces(q, near)
const defaultResolve = (p: Place) => placeToLocation(p)


const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent'

export function LocationPicker({
  location,
  onChange,
  favorites = [],
  search = defaultSearch,
  resolve = defaultResolve,
  locate = locateAndName,
}: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<{ query: string; results: Place[]; error?: string } | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const panelId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    const closeOutside = ({ target }: MouseEvent) => {
      if (target instanceof Node && !triggerRef.current?.contains(target) && !panelRef.current?.contains(target)) {
        setOpen(false)
      }
    }
    document.addEventListener('click', closeOutside, true)
    return () => document.removeEventListener('click', closeOutside, true)
  }, [open])

  const trimmed = query.trim()
  const { latitude, longitude } = location
  useEffect(() => {
    if (trimmed.length < 2) return
    let cancelled = false
    const timer = setTimeout(() => {
      search(trimmed, { latitude, longitude }).then(
        (results) => !cancelled && setFound({ query: trimmed, results }),
        (e: Error) => !cancelled && setFound({ query: trimmed, results: [], error: e.message }),
      )
    }, 400)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [trimmed, search, latitude, longitude])

  const finish = (l: Location) => {
    onChange(l)
    setOpen(false)
    setQuery('')
    setFound(null)
    setBusy(null)
    setError(null)
  }

  const run = (label: string, task: () => Promise<Location>) => {
    setBusy(label)
    setError(null)
    task().then(finish, (e: Error) => {
      setBusy(null)
      setError(e.message)
    })
  }

  const searching = trimmed.length >= 2 && found?.query !== trimmed
  const results = trimmed.length >= 2 && found?.query === trimmed ? found : null

  return (
    <div className="min-w-0 flex-1">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={`-mx-2 flex max-w-full flex-col items-start rounded-lg px-2 py-1 text-left hover:bg-raised ${focusRing}`}
      >
        <span className="text-sm text-muted">Ngắm từ</span>
        <span className="flex max-w-full items-center gap-1.5 text-lg font-medium leading-snug text-ink">
          <span>{location.name}</span>
          <svg aria-hidden viewBox="0 0 12 12" className={`h-3 w-3 shrink-0 fill-muted transition-transform ${open ? 'rotate-180' : ''}`}>
            <path d="M1.5 4 6 8.5 10.5 4z" />
          </svg>
        </span>
        {location.detail && <span className="line-clamp-1 max-w-full text-sm text-muted">{location.detail}</span>}
      </button>

      {open && (
        <div ref={panelRef} id={panelId} className="absolute inset-x-0 top-full z-20 mt-2 space-y-4 rounded-2xl border border-line bg-panel p-4 shadow-2xl shadow-black/40">
          <button
            type="button"
            onClick={() => run('gps', locate)}
            disabled={!!busy}
            className={`w-full rounded-xl border border-line bg-raised px-3 py-2.5 text-left text-ink hover:border-faint disabled:opacity-60 ${focusRing}`}
          >
            {busy === 'gps' ? 'Đang lấy vị trí…' : 'Dùng vị trí hiện tại (GPS)'}
          </button>

          <div>
            <label htmlFor={`${panelId}-q`} className="text-sm text-muted">
              Tìm địa điểm cụ thể: đồi, bãi biển, phường, khu cắm trại…
            </label>
            <div className="relative mt-1">
              <input
                ref={inputRef}
                id={`${panelId}-q`}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ví dụ: đồi chè Cầu Đất"
                autoComplete="off"
                className="w-full rounded-xl border border-line bg-night py-2.5 pl-3 pr-11 text-ink placeholder:text-faint focus:border-accent focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Xóa tìm kiếm"
                  className={`absolute inset-y-0 right-0 w-11 rounded-xl text-2xl text-muted hover:text-ink ${focusRing}`}
                  onClick={() => {
                    setQuery('')
                    setFound(null)
                    inputRef.current?.focus()
                  }}
                >
                  ×
                </button>
              )}
            </div>
            {searching && <p className="mt-2 text-sm text-muted">Đang tìm…</p>}
            {results?.error && <p className="mt-2 text-sm text-accent">{results.error}</p>}
            {results && !results.error && results.results.length === 0 && (
              <p className="mt-2 text-sm text-muted">Không thấy “{trimmed}”. Thử tên ngắn hơn hoặc thêm tên tỉnh.</p>
            )}
            {results && results.results.length > 0 && (
              <ul className="mt-2 max-h-[min(16rem,40dvh)] divide-y divide-line overflow-y-auto overscroll-contain">
                {results.results.map((p, i) => (
                  <li key={`${p.latitude},${p.longitude},${i}`}>
                    <button
                      type="button"
                      disabled={!!busy}
                      onClick={() => run(`place-${i}`, () => resolve(p))}
                      className={`w-full break-words py-2 text-left -outline-offset-2 hover:bg-raised disabled:opacity-60 ${focusRing}`}
                    >
                      <span className="block text-ink">{busy === `place-${i}` ? `${p.name}…` : p.name}</span>
                      {p.detail && <span className="block text-sm text-muted">{p.detail}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {error && <p className="text-sm text-accent">{error}</p>}

          {favorites.length > 0 && (
            <div>
              <p className="text-sm text-muted">Đã lưu</p>
              {favorites.map((place) => (
                <button key={`${place.latitude},${place.longitude}`} type="button" disabled={!!busy} onClick={() => finish(place)}
                  className={`block w-full break-words py-2 text-left text-accent hover:underline ${focusRing}`}>
                  {place.name}
                </button>
              ))}
            </div>
          )}

          <div>
            <p className="text-sm text-muted">Hoặc chọn nhanh</p>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Thành phố có sẵn">
              {PRESET_LOCATIONS.map((l) => (
                <button
                  key={l.name}
                  type="button"
                  onClick={() => finish(l)}
                  aria-pressed={samePlace(l, location)}
                  className={`rounded-full border border-line px-3 py-1.5 text-sm text-muted hover:text-ink aria-pressed:border-accent aria-pressed:text-ink ${focusRing}`}
                >
                  {l.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
