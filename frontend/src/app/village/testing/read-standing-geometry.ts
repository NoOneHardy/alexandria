import type {Building} from '@alexandria/common/building-schema'
import {type BufferGeometry, Matrix4} from 'three'
import type {BuildingInstances} from '../models/building-instances'

// The Building's part of these instances, where it stands in the Village.
export function readStandingGeometry(
  {mesh, buildings}: BuildingInstances,
  building: Building
): BufferGeometry | undefined {
  const index = buildings.indexOf(building)
  if (index === -1) return undefined
  const placement = new Matrix4()
  mesh.getMatrixAt(index, placement)
  return mesh.geometry.clone().applyMatrix4(placement)
}
