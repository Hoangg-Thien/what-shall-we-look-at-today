import type { Location } from '../types'

export const STORAGE_KEY = 'toi-nay-ngam-gi:location'

function browserStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}

function isLocation(v: unknown): v is Location {
  if (!v || typeof v !== 'object') return false
  const l = v as Record<string, unknown>
  return (
    typeof l.name === 'string' &&
    typeof l.latitude === 'number' &&
    typeof l.longitude === 'number' &&
    typeof l.elevation === 'number' &&
    typeof l.timezone === 'string' &&
    (l.source === 'gps' || l.source === 'search' || l.source === 'preset' || l.source === 'link')
  )
}

/** The last chosen location, or null if none or unreadable. */
export function loadSavedLocation(storage: Storage | undefined = browserStorage()): Location | null {
  try {
    const raw = storage?.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return isLocation(parsed) ? parsed : null
  } catch {
    return null
  }
}

/** Remember the location. Silently does nothing if storage is unavailable. */
export function saveLocation(location: Location, storage: Storage | undefined = browserStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(location))
  } catch {
    // Private browsing or quota: not worth bothering the user about.
  }
}
