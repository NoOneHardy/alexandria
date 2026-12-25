import {formatDate} from '@angular/common'
import {Pipe, type PipeTransform} from '@angular/core'

const DAY_MS = 24 * 60 * 60 * 1000
const COUNTED_DAYS_MAX = 13

// In UTC every day has 24 hours, also when the clocks change here.
function countDaysSinceEpoch(time: Date): number {
  return Date.UTC(time.getFullYear(), time.getMonth(), time.getDate()) / DAY_MS
}

/** The day of a change as a person says it: counted while recent, then its date. */
@Pipe({name: 'dayLabel'})
export class DayLabelPipe implements PipeTransform {
  transform(time: string): string {
    const daysAgo =
      countDaysSinceEpoch(new Date()) - countDaysSinceEpoch(new Date(time))
    if (daysAgo <= 0) return 'today'
    if (daysAgo === 1) return 'yesterday'
    if (daysAgo <= COUNTED_DAYS_MAX) return `${String(daysAgo)} days ago`
    return formatDate(time, 'mediumDate', 'en-US')
  }
}
