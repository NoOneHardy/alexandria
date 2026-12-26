import {vi} from 'vitest'

/** jsdom has none. `vi.unstubAllGlobals` takes it away again. */
export function stubIntersectionObserver(): void {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe = vi.fn()
      disconnect = vi.fn()
    }
  )
}
