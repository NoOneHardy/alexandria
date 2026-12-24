import {Box3} from 'three'
import type {MergedModel} from '../models/merged-model'

export function measureModel(model: MergedModel): Box3 {
  const bounds = new Box3()
  for (const geometry of model.values()) {
    geometry.computeBoundingBox()
    if (geometry.boundingBox !== null) bounds.union(geometry.boundingBox)
  }
  return bounds
}
