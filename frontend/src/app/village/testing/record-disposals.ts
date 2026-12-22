import type {EventDispatcher} from 'three'

type Disposable = EventDispatcher<{dispose: object}>

export function recordDisposals(resources: Disposable[]): Set<Disposable> {
  const disposed = new Set<Disposable>()
  for (const resource of resources) {
    resource.addEventListener('dispose', () => disposed.add(resource))
  }
  return disposed
}
