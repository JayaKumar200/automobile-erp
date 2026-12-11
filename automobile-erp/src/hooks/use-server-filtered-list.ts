import { useEffect, useState } from 'react'

export const EMPTY_SERVER_LIST: never[] = []

interface FilterResult<T> {
  query: string
  source: T
  items: T | null
  error: string | null
}

export function useServerFilteredList<T>(
  source: T,
  query: string,
  load: (query: string) => Promise<T>,
) {
  const [result, setResult] = useState<FilterResult<T> | null>(null)

  useEffect(() => {
    if (!query) return

    let active = true

    load(query)
      .then((items) => {
        if (active) setResult({ query, source, items, error: null })
      })
      .catch((cause: unknown) => {
        if (!active) return
        setResult({
          query,
          source,
          items: null,
          error:
            cause instanceof Error
              ? cause.message
              : 'Failed to apply server-side filters.',
        })
      })

    return () => {
      active = false
    }
  }, [load, query, source])

  const currentResult =
    query && result?.query === query && result.source === source
      ? result
      : null
  const items = query ? currentResult?.items ?? null : source

  return { items, error: currentResult?.error ?? null }
}
