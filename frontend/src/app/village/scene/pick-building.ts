import type {Building} from '@alexandria/common/building-schema'
import {Mesh, type Object3D, type Raycaster} from 'three'
import type {PlacedBuildings} from '../models/placed-buildings'

export function pickBuilding(
  raycaster: Raycaster,
  {instances, customBuildings}: PlacedBuildings
): Building | undefined {
  const hits = raycaster.intersectObjects(
    [
      ...instances.map(({mesh}) => mesh),
      ...customBuildings.map(({model}) => model)
    ],
    true
  )
  const hit = hits.find(({object}) => object instanceof Mesh)
  if (hit === undefined) return undefined
  const {object, instanceId} = hit
  const hitInstances = instances.find(({mesh}) => mesh === object)
  if (hitInstances !== undefined && instanceId !== undefined) {
    return hitInstances.buildings[instanceId]
  }
  return customBuildings.find(({model}) => isPartOf(object, model))?.building
}

function isPartOf(part: Object3D, model: Object3D): boolean {
  let isPart = false
  part.traverseAncestors((ancestor) => {
    isPart ||= ancestor === model
  })
  return isPart
}
