import type {Idea} from '@alexandria/common/idea-schema'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'

/** What stands in the Village on one day. */
export interface VillageDay {
  plan: VillagePlan
  /** The Ideas of its Buildings as they were on that day, by their ids. */
  ideas: ReadonlyMap<string, Idea>
}
