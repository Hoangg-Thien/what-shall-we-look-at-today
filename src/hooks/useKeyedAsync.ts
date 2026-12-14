import { useEffect, useState } from 'react'

type Result<T> = { key: string; value: T | null; error: string | null }

/**
 * Runs `load` whenever `key` changes and keeps only the latest answer.
 * `load` should depend on nothing that `key` does not capture.
 */
export function useKeyedAsync<T>(key: string, load: () => Promise<T>) {
  const [result, setResult] = useState<Result<T> | null>(null)

  useEffect(() => {
    let cancelled = false
    load().then(
      (value) => !cancelled && setResult({ key, value, error: null }),
      (e: Error) => !cancelled && setResult({ key, value: null, error: e.message }),
    )
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const current = result?.key === key ? result : null
  return { value: current?.value ?? null, error: current?.error ?? null, loading: current === null }
}
