import {formatDate} from '@angular/common'
import {Pipe, type PipeTransform} from '@angular/core'
import {DAY_MS} from '../../shared/services/day-ms'

const COUNTED_DAYS_MAX = 13

// In UTC every day has 24 hours, also when the clocks change here.
function countDaysSinceEpoch(time: Date): number {
  return Date.UTC(time.getFullYear(), time.getMonth(), time.getDate()) / DAY_MS
}

/**
 * The day of a change as a person says it: counted while recent, then its date,
 * which gets an "on" inside a sentence.
 */
@Pipe({name: 'dayLabel'})
export class DayLabelPipe implements PipeTransform {
  transform(time: string, place: 'alone' | 'in-sentence' = 'alone'): string {
    const daysAgo =
      countDaysSinceEpoch(new Date()) - countDaysSinceEpoch(new Date(time))
    if (daysAgo <= 0) return 'today'
    if (daysAgo === 1) return 'yesterday'
    if (daysAgo <= COUNTED_DAYS_MAX) return `${String(daysAgo)} days ago`
    const date = formatDate(time, 'd MMM y', 'en-US')
    return place === 'in-sentence' ? `on ${date}` : date
  }
}
