import type {VillageChange} from './village-change'

/** Days are counted as in `countDaysSinceEpoch`. */
export interface VillageTimeline {
  /** The day of the first change that has a date. */
  firstDay: number
  today: number
  /** The days on which any Building changed, the first one first. */
  changedDays: readonly number[]
  /** Those with a date, the oldest first. */
  changes: readonly VillageChange[]
}
