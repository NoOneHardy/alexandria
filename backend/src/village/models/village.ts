import type {VillagePlan} from '@alexandria/common/village-plan-schema'

export interface Village {
  /** Gives every Idea arriving in the Brickyard or a Neighbourhood the first free plot there, every new Neighbourhood the next free place on the spiral and every crowded one a further cell beside it, and keeps them there. */
  plan(): VillagePlan
}
