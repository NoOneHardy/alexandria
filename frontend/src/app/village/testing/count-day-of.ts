import {countDaysSinceEpoch} from '../../shared/services/count-days-since-epoch'

/** The number of a day, with the month as a person counts it. */
export function countDayOf(month: number, date: number, year = 2026): number {
  return countDaysSinceEpoch(new Date(year, month - 1, date))
}
