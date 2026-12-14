import { useCallback, useState } from 'react'

export const RED_MODE_KEY = 'toi-nay-ngam-gi:red-mode'
const THEME_COLOR = { blue: '#091122', red: '#0a0505' }

function apply(on: boolean) {
  const root = document.documentElement
  if (on) root.dataset.theme = 'red'
  else delete root.dataset.theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', on ? THEME_COLOR.red : THEME_COLOR.blue)
}

/** Red mode on/off, remembered between visits. index.html applies it before first paint. */
export function useRedMode(): [boolean, () => void] {
  const [on, setOn] = useState(() => document.documentElement.dataset.theme === 'red')
  const toggle = useCallback(() => {
    setOn((prev) => {
      const next = !prev
      apply(next)
      try {
        localStorage.setItem(RED_MODE_KEY, next ? '1' : '0')
      } catch {
        // Storage unavailable: the mode still applies for this visit.
      }
      return next
    })
  }, [])
  return [on, toggle]
}
