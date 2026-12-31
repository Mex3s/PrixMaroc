export interface SharedRequest<T> {
  promise: Promise<T>
  controller: AbortController
  subscribers: number
  settled: boolean
}

export interface SharedRequestSubscription<T> {
  promise: Promise<T>
  cancel: () => void
}

/**
 * Share one in-flight request per key. This prevents React StrictMode's
 * development double-effect from issuing duplicate reads (or duplicate
 * search writes), while still aborting the request once no active view needs it.
 */
export function subscribeInFlight<T>(
  registry: Map<string, SharedRequest<T>>,
  key: string,
  load: (signal: AbortSignal) => Promise<T>,
): SharedRequestSubscription<T> {
  let entry = registry.get(key)

  if (!entry) {
    const controller = new AbortController()
    const promise = load(controller.signal)
    const created: SharedRequest<T> = { promise, controller, subscribers: 0, settled: false }
    promise
      .finally(() => {
        created.settled = true
        if (registry.get(key) === created) {
          registry.delete(key)
        }
      })
      .catch(() => {
        // Callers handle the original promise rejection.
      })
    registry.set(key, created)
    entry = created
  }

  const activeEntry = entry
  activeEntry.subscribers += 1

  return {
    promise: activeEntry.promise,
    cancel() {
      activeEntry.subscribers = Math.max(0, activeEntry.subscribers - 1)
      if (activeEntry.subscribers > 0 || activeEntry.settled) {
        return
      }

      globalThis.setTimeout(() => {
        if (activeEntry.subscribers === 0 && !activeEntry.settled) {
          if (registry.get(key) === activeEntry) {
            registry.delete(key)
          }
          activeEntry.controller.abort()
        }
      }, 0)
    },
  }
}

export function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  )
}
