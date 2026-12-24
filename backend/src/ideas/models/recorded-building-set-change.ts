import type {BuildingSetChange} from '@alexandria/common/building-set-change-schema'

export interface RecordedBuildingSetChange {
  ideaId: string
  version: number
  change: BuildingSetChange
}
