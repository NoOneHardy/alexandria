import {Box3} from 'three'
import type {BuildingModel} from '../models/building-model'
import type {BuildParts} from '../models/build-parts'
import {HALF_PLOT} from './half-plot'
import {MAX_BUILDING_TURN_RADIANS} from './max-building-turn-radians'
import {mergeParts} from './merge-parts'

// A variant's parts face +z and stand on y = 0 within a 3 × 3 plot.
export function buildBuildingModel(buildParts: BuildParts): BuildingModel {
  const model = mergeParts(buildParts())
  makeRoomToTurn(model)
  return model
}

// Shrinks the footprint of a model that fills its plot so far that its corners
// would leave the plot when the Building turns.
function makeRoomToTurn(model: BuildingModel): void {
  const bounds = new Box3()
  for (const geometry of model.values()) {
    geometry.computeBoundingBox()
    if (geometry.boundingBox !== null) bounds.union(geometry.boundingBox)
  }
  const halfWidth = Math.max(-bounds.min.x, bounds.max.x)
  const halfDepth = Math.max(-bounds.min.z, bounds.max.z)
  const cos = Math.cos(MAX_BUILDING_TURN_RADIANS)
  const sin = Math.sin(MAX_BUILDING_TURN_RADIANS)
  const furthestReach = Math.max(
    halfWidth * cos + halfDepth * sin,
    halfWidth * sin + halfDepth * cos
  )
  if (furthestReach <= HALF_PLOT) return
  const scale = HALF_PLOT / furthestReach
  for (const geometry of model.values()) geometry.scale(scale, 1, scale)
}
