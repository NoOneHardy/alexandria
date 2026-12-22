import type {RoadStage} from '@alexandria/common/road-stage-schema'

export const ROAD_WIDTHS: Record<RoadStage, number> = {
  dirt: 1.1,
  gravel: 1.1,
  'small-road': 1.1,
  'decorated-road': 1.4,
  'busy-road': 1.4
}
