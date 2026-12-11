type ListQueryValue = string | number | boolean | null | undefined

export function buildListQuery(
  filters: Record<string, ListQueryValue>,
): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (
      value === null ||
      value === undefined ||
      value === '' ||
      value === 'All' ||
      value === 'all'
    ) {
      continue
    }
    params.set(key, String(value))
  }
  return params.toString()
}

export function withListQuery(path: string, query?: string): string {
  return query ? `${path}?${query}` : path
}
