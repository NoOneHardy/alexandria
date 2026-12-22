import type {BuildParts} from '../models/build-parts'
import type {RoadDecorationKind} from '../models/road-decoration-kind'
import {buildPlanter} from './build-planter'
import {buildStreetLamp} from './build-street-lamp'
import {buildTree} from './build-tree'

export const ROAD_DECORATION_BUILDERS: Record<RoadDecorationKind, BuildParts> =
  {
    tree: () => buildTree(0, 0, 1.5, 'foliage'),
    'street-lamp': buildStreetLamp,
    planter: buildPlanter
  }
