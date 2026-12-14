/**
 * Annual meteor showers. Peaks are stored as solar longitudes (IMO), so the
 * date is computed for any year instead of being hard-coded.
 */
import { Body, Illumination, SearchSunLongitude } from 'astronomy-engine'
import data from './data/meteor-showers.json'
import type { MeteorShowerEvent } from '@/lib/types'

export interface MeteorShower {
  id: string
  name: string
  nameVi: string
  /** Peak, degrees of solar longitude, J2000. */
  solarLongitude: number
  zhr: number
  /** Radiant right ascension, hours (J2000). */
  ra: number
  /** Radiant declination, degrees (J2000). */
  dec: number
  /** Entry speed, km/s. */
  speed: number
}

export const METEOR_SHOWERS: MeteorShower[] = data.showers

/** Precession of the equinox: J2000 longitudes grow by ~1.397° per century in the equinox of date. */
function longitudeOfDate(j2000Longitude: number, year: number): number {
  return (j2000Longitude + 0.01397 * (year - 2000) + 360) % 360
}

/** Peak instant of `shower` in calendar year `year` (UTC). */
export function showerPeak(shower: MeteorShower, year: number): Date | null {
  const t = SearchSunLongitude(longitudeOfDate(shower.solarLongitude, year), new Date(Date.UTC(year, 0, 1)), 366)
  return t ? t.date : null
}

function describe(shower: MeteorShower, moonIllumination: number): string {
  const moon =
    moonIllumination < 0.3
      ? 'Trăng mờ, điều kiện ngắm tốt.'
      : moonIllumination < 0.6
        ? 'Trăng sáng vừa, sẽ che bớt sao băng mờ.'
        : 'Trăng sáng, chỉ thấy được sao băng sáng.'
  return `Tới khoảng ${shower.zhr} sao băng/giờ khi trời tối hoàn toàn, đẹp nhất sau nửa đêm. ${moon}`
}

/** Shower peaks with from ≤ peak ≤ to, in time order. */
export function getMeteorShowerEvents(from: Date, to: Date): MeteorShowerEvent[] {
  const events: MeteorShowerEvent[] = []
  for (let year = from.getUTCFullYear(); year <= to.getUTCFullYear(); year++) {
    for (const shower of METEOR_SHOWERS) {
      const time = showerPeak(shower, year)
      if (!time || time < from || time > to) continue
      const moonIllumination = Illumination(Body.Moon, time).phase_fraction
      events.push({
        id: `meteor-${shower.id}-${year}`,
        kind: 'meteor-shower',
        time,
        title: shower.nameVi,
        description: describe(shower, moonIllumination),
        showerId: shower.id,
        zhr: shower.zhr,
        moonIllumination,
        radiant: { ra: shower.ra, dec: shower.dec },
      })
    }
  }
  return events.sort((a, b) => a.time.getTime() - b.time.getTime())
}
