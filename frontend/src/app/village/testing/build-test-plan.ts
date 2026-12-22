import type {VillagePlan} from '@alexandria/common/village-plan-schema'

export function buildTestPlan(plan: Partial<VillagePlan> = {}): VillagePlan {
  return {
    neighbourhoods: [],
    buildings: [],
    scenery: [],
    paths: [],
    roadStage: 'dirt',
    ...plan
  }
}
