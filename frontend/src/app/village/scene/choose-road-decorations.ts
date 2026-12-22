import type {PathSegment} from '@alexandria/common/path-segment-schema'
import type {RoadStage} from '@alexandria/common/road-stage-schema'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import type {VillagePosition} from '@alexandria/common/village-position-schema'
import type {RoadDecoration} from '../models/road-decoration'
import type {RoadDecorationKind} from '../models/road-decoration-kind'
import {HALF_PLOT} from './half-plot'
import {ROAD_WIDTHS} from './road-widths'

const DISTANCE_BETWEEN_DECORATIONS = 1
// Far enough from the ends of a segment to stay off a road that meets it there.
const DISTANCE_FROM_START = 2.5
const DISTANCE_FROM_END = 1.5
const DISTANCE_FROM_ROAD = 0.35
// How far a decoration may reach from its middle, on each side.
const DECORATION_REACH = 0.5

// What stands on each side of a road, repeated along it. Null leaves a gap.
type RoadsidePattern = (RoadDecorationKind | null)[]

const ROADSIDE_PATTERNS: Record<
  RoadStage,
  {left: RoadsidePattern; right: RoadsidePattern} | null
> = {
  dirt: null,
  gravel: null,
  'small-road': null,
  'decorated-road': {
    left: ['street-lamp', null, null, null, 'planter', null, null, null],
    right: ['planter', null, null, null, 'street-lamp', null, null, null]
  },
  'busy-road': {
    left: ['tree', 'street-lamp', 'tree', 'planter'],
    right: ['tree', 'planter', 'tree', 'street-lamp']
  }
}

export function chooseRoadDecorations({
  paths,
  buildings,
  roadStage
}: Pick<VillagePlan, 'paths' | 'buildings' | 'roadStage'>): RoadDecoration[] {
  const patterns = ROADSIDE_PATTERNS[roadStage]
  if (patterns === null) return []
  const distanceFromMiddle = ROAD_WIDTHS[roadStage] / 2 + DISTANCE_FROM_ROAD
  return paths
    .flatMap((segment) => [
      ...lineRoadside(segment, patterns.left, distanceFromMiddle),
      ...lineRoadside(segment, patterns.right, -distanceFromMiddle)
    ])
    .filter(({position}) =>
      buildings.every((building) => isClearOfPlot(position, building.position))
    )
}

function lineRoadside(
  {from, to}: PathSegment,
  pattern: RoadsidePattern,
  distanceFromMiddle: number
): RoadDecoration[] {
  const length = Math.hypot(to.x - from.x, to.z - from.z)
  const along = {x: (to.x - from.x) / length, z: (to.z - from.z) / length}
  const decorations: RoadDecoration[] = []
  for (
    let index = 0, distance = DISTANCE_FROM_START;
    distance <= length - DISTANCE_FROM_END;
    index += 1, distance += DISTANCE_BETWEEN_DECORATIONS
  ) {
    const kind = pattern[index % pattern.length] ?? null
    if (kind === null) continue
    decorations.push({
      kind,
      position: {
        x: from.x + along.x * distance - along.z * distanceFromMiddle,
        z: from.z + along.z * distance + along.x * distanceFromMiddle
      }
    })
  }
  return decorations
}

function isClearOfPlot(
  position: VillagePosition,
  plot: VillagePosition
): boolean {
  return (
    Math.max(Math.abs(position.x - plot.x), Math.abs(position.z - plot.z)) >=
    HALF_PLOT + DECORATION_REACH
  )
}
