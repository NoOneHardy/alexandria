import type {Building} from '@alexandria/common/building-schema'
import type {PathSegment} from '@alexandria/common/path-segment-schema'
import type {VillagePosition} from '@alexandria/common/village-position-schema'

/**
 * The paths that lead from these Buildings to the Brickyard. Each one starts in
 * the middle of a Cell and leads a Cell closer.
 */
export function choosePathsToBrickyard(
  buildings: readonly Building[],
  paths: readonly PathSegment[]
): PathSegment[] {
  const chosen = new Set<PathSegment>()
  for (const {homeProblemId, position} of buildings) {
    // The Brickyard is where every path ends.
    if (homeProblemId === null) continue
    let path = findNearestStart(position, paths)
    while (path !== undefined && !chosen.has(path)) {
      chosen.add(path)
      path = findPathOnFrom(path.to, paths)
    }
  }
  return paths.filter((path) => chosen.has(path))
}

function findNearestStart(
  position: VillagePosition,
  paths: readonly PathSegment[]
): PathSegment | undefined {
  const measureDistance = ({from}: PathSegment): number =>
    Math.hypot(from.x - position.x, from.z - position.z)
  return paths.reduce<PathSegment | undefined>(
    (nearest, path) =>
      nearest !== undefined && measureDistance(nearest) <= measureDistance(path)
        ? nearest
        : path,
    undefined
  )
}

function findPathOnFrom(
  {x, z}: VillagePosition,
  paths: readonly PathSegment[]
): PathSegment | undefined {
  return paths.find(({from}) => from.x === x && from.z === z)
}
