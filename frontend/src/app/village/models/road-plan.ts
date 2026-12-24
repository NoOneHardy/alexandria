import type {VillagePlan} from '@alexandria/common/village-plan-schema'

export type RoadPlan = Pick<VillagePlan, 'paths' | 'buildings' | 'roadStage'>
