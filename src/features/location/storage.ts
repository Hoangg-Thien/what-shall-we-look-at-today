import { isTimeZone } from '@/lib/time'
import type { Location } from '@/lib/types'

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
    typeof l.latitude === 'number' && Math.abs(l.latitude) <= 90 &&
    typeof l.longitude === 'number' && Math.abs(l.longitude) <= 180 &&
    Number.isFinite(l.elevation) &&
    (l.detail === undefined || typeof l.detail === 'string') &&
    typeof l.timezone === 'string' && isTimeZone(l.timezone) &&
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

const FAVORITES_KEY = 'toi-nay-ngam-gi:favorites'

export function loadFavorites(storage = browserStorage()): Location[] {
  try {
    const places: unknown = JSON.parse(storage?.getItem(FAVORITES_KEY) ?? '[]')
    return Array.isArray(places) ? places.filter(isLocation) : []
  } catch {
    return []
  }
}

export function saveFavorites(places: Location[], storage = browserStorage()): boolean {
  if (!storage) return false
  try {
    storage.setItem(FAVORITES_KEY, JSON.stringify(places))
    return true
  } catch {
    return false
  }
}

export const samePlace = (a: Location, b: Location) => a.latitude === b.latitude && a.longitude === b.longitude
