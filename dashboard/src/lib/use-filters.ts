import { useSearchParams } from 'react-router'

/** Filters live in the address, so a filtered view can be bookmarked or shared. */
export function useFilters<T extends Record<string, string>>(defaults: T) {
  const [params, setParams] = useSearchParams()
  const filters = Object.fromEntries(
    Object.entries(defaults).map(([key, value]) => [key, params.get(key) ?? value]),
  ) as T

  /** Every change goes back to the first page, unless it sets the page itself. */
  const change = (values: Partial<T>) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('page')
        for (const [key, value] of Object.entries(values)) {
          if (value === defaults[key]) next.delete(key)
          else next.set(key, String(value))
        }
        return next
      },
      { replace: true },
    )

  return { filters, change, reset: () => setParams({}, { replace: true }) }
}
