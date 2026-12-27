import {DAY_MS} from './day-ms'

/**
 * The number of the calendar day a time falls on here. Counted in UTC, where
 * every day has 24 hours, also when the clocks change here.
 */
export function countDaysSinceEpoch(time: Date): number {
  return Date.UTC(time.getFullYear(), time.getMonth(), time.getDate()) / DAY_MS
}
