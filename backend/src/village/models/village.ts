import type {VillagePlan} from '@alexandria/common/village-plan-schema'

export interface Village {
  /** Gives every Idea without a plot the first free one and keeps it there. */
  plan(): VillagePlan
}
