import type {MergedModel} from '../models/merged-model'
import type {BuildParts} from '../models/build-parts'
import {HALF_PLOT} from './half-plot'
import {measureModel} from './measure-model'
import {measureTurnedReach} from './measure-turned-reach'
import {mergeParts} from './merge-parts'

// A variant's parts face +z and stand on y = 0 within a 3 × 3 plot.
export function buildBuildingModel(buildParts: BuildParts): MergedModel {
  const model = mergeParts(buildParts())
  makeRoomToTurn(model)
  return model
}

// Shrinks the footprint of a model that fills its plot so far that its corners
// would leave the plot when the Building turns.
function makeRoomToTurn(model: MergedModel): void {
  const bounds = measureModel(model)
  const halfWidth = Math.max(-bounds.min.x, bounds.max.x)
  const halfDepth = Math.max(-bounds.min.z, bounds.max.z)
  const furthestReach = measureTurnedReach(halfWidth, halfDepth)
  if (furthestReach <= HALF_PLOT) return
  const scale = HALF_PLOT / furthestReach
  for (const geometry of model.values()) geometry.scale(scale, 1, scale)
}
