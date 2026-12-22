import type {VillagePosition} from '@alexandria/common/village-position-schema'
import type {RoadDecorationKind} from './road-decoration-kind'

export interface RoadDecoration {
  kind: RoadDecorationKind
  position: VillagePosition
}
