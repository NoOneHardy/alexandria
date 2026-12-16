import type {VillagePlan} from '@alexandria/common/village-plan-schema'

export interface Village {
  /** Gives every Idea arriving in the Brickyard or a Neighbourhood the first free plot there, and every new Neighbourhood the next free place on the spiral, and keeps them there. */
  plan(): VillagePlan
}
