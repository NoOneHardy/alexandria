import type {VillagePlan} from '@alexandria/common/village-plan-schema'

export interface Village {
  /** Settles the Ideas that left or arrived since the last plan and keeps the Village compact: Neighbourhoods and the Brickyard give up ground they don't need, and gaps close. Without a change, everything stays in place. */
  plan(): VillagePlan
}
