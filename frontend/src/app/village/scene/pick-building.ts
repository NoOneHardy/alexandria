import type {Building} from '@alexandria/common/building-schema'
import type {Raycaster} from 'three'
import type {BuildingInstances} from '../models/building-instances'

export function pickBuilding(
  raycaster: Raycaster,
  placed: BuildingInstances[]
): Building | undefined {
  const [hit] = raycaster.intersectObjects(
    placed.map(({mesh}) => mesh),
    false
  )
  if (hit?.instanceId === undefined) return undefined
  return placed.find(({mesh}) => mesh === hit.object)?.buildings[hit.instanceId]
}
