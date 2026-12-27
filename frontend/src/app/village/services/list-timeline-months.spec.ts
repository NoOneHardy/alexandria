import {describe, expect, it} from 'vitest'
import {countDaysSinceEpoch} from '../../shared/services/count-days-since-epoch'
import {listTimelineMonths} from './list-timeline-months'

function listLabels(
  from: [number, number, number],
  to: [number, number, number]
): string[] {
  return listTimelineMonths(
    countDaysSinceEpoch(new Date(...from)),
    countDaysSinceEpoch(new Date(...to))
  ).map(({label}) => label)
}

describe('listTimelineMonths', () => {
  it('names each month where it begins', () => {
    const days = {
      first: countDaysSinceEpoch(new Date(2026, 10, 21)),
      last: countDaysSinceEpoch(new Date(2026, 11, 21))
    }

    expect(listTimelineMonths(days.first, days.last)).toEqual([
      {day: countDaysSinceEpoch(new Date(2026, 11, 1)), label: 'Dec'}
    ])
    expect(listLabels([2026, 5, 18], [2026, 11, 22])).toEqual([
      'Jul',
      'Aug',
      'Sept',
      'Oct',
      'Nov',
      'Dec'
    ])
  })

  it('names nothing while no month begins', () => {
    expect(listLabels([2026, 11, 2], [2026, 11, 22])).toEqual([])
  })

  it('leaves months out where they would lie over each other, and tells the years apart', () => {
    expect(listLabels([2025, 8, 10], [2026, 11, 22])).toEqual([
      'Nov',
      '2026',
      'Mar',
      'May',
      'Jul',
      'Sept',
      'Nov'
    ])
    expect(listLabels([2010, 5, 1], [2026, 5, 1])).toEqual([
      '2013',
      '2016',
      '2019',
      '2022',
      '2025'
    ])
  })
})
