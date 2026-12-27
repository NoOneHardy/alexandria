import {formatDate} from '@angular/common'
import {Pipe, type PipeTransform} from '@angular/core'
import {countDaysSinceEpoch} from '../services/count-days-since-epoch'

const COUNTED_DAYS_MAX = 13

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
