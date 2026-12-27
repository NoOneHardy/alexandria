import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import type {VillageTimeline} from '../../models/village-timeline'
import {countDayOf} from '../../testing/count-day-of'
import {VillageTimelineComponent} from './village-timeline.component'

interface Timeline {
  isPlaying: Signal<boolean>
  dateLabel: Signal<string>
  lastChange: Signal<string>
  changeDots: Signal<number[]>
  playOrPause: () => void
  goTo: (day: number) => void
}

const FIRST_DAY = countDayOf(8, 23)
const TODAY = countDayOf(12, 1)
const MIDDLE = countDayOf(10, 12)
const TIMELINE: VillageTimeline = {
  firstDay: FIRST_DAY,
  today: TODAY,
  changedDays: [FIRST_DAY, MIDDLE],
  changes: [
    {day: FIRST_DAY, text: 'Kettle was captured'},
    {day: MIDDLE, text: 'Kettle became Explored'},
    {day: MIDDLE, text: 'Teapot was captured'}
  ]
}

function openTimeline(
  day: number | null = null,
  timeline: VillageTimeline = TIMELINE
) {
  const fixture = TestBed.createComponent(VillageTimelineComponent)
  fixture.componentRef.setInput('timeline', timeline)
  fixture.componentRef.setInput('day', day)
  fixture.componentRef.setInput('explainsPin', false)
  return {
    fixture,
    shown: fixture.componentInstance.day,
    timeline: fixture.componentInstance as unknown as Timeline
  }
}

describe('VillageTimelineComponent', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('replays from the first day to today in about 13 seconds, once asked to', () => {
    const {timeline, shown} = openTimeline()
    vi.advanceTimersByTime(20_000)
    expect(shown()).toBeNull()

    timeline.playOrPause()
    expect(shown()).toBe(FIRST_DAY)
    vi.advanceTimersByTime(6500)
    expect(shown()).toBeGreaterThanOrEqual(MIDDLE - 2)
    expect(shown()).toBeLessThanOrEqual(MIDDLE + 2)
    vi.advanceTimersByTime(6000)
    expect(timeline.isPlaying()).toBe(true)
    vi.advanceTimersByTime(700)

    expect(shown()).toBeNull()
    expect(timeline.isPlaying()).toBe(false)
  })

  it('pauses on a day and goes on from there at the same speed', () => {
    const {timeline, shown} = openTimeline(MIDDLE)

    timeline.playOrPause()
    vi.advanceTimersByTime(1300)
    timeline.playOrPause()
    const pausedOn = shown()
    vi.advanceTimersByTime(20_000)

    expect(shown()).toBe(pausedOn)
    expect(pausedOn).toBeGreaterThanOrEqual(MIDDLE + 9)
    expect(pausedOn).toBeLessThanOrEqual(MIDDLE + 10)

    timeline.playOrPause()
    vi.advanceTimersByTime(1300)
    expect(shown()).toBeGreaterThanOrEqual(MIDDLE + 18)
  })

  it.each([
    [
      'the timeline is moved',
      ({timeline}: ReturnType<typeof openTimeline>) => {
        timeline.goTo(MIDDLE)
      },
      MIDDLE
    ],
    [
      'something else goes back to today',
      ({shown}: ReturnType<typeof openTimeline>) => {
        shown.set(null)
      },
      null
    ]
  ])('stops playing when %s', (_when, chooseDay, day) => {
    const opened = openTimeline()
    opened.timeline.playOrPause()
    vi.advanceTimersByTime(1000)

    chooseDay(opened)
    vi.advanceTimersByTime(1000)

    expect(opened.timeline.isPlaying()).toBe(false)
    expect(opened.shown()).toBe(day)
  })

  it('stops playing when a person leaves the Village', () => {
    const {timeline, shown, fixture} = openTimeline()
    timeline.playOrPause()
    vi.advanceTimersByTime(1000)

    fixture.destroy()
    const leftOn = shown()
    vi.advanceTimersByTime(1000)

    expect(shown()).toBe(leftOn)
  })

  it('is on today again when moved to its end', () => {
    const {timeline, shown} = openTimeline(MIDDLE)

    timeline.goTo(TODAY)

    expect(shown()).toBeNull()
  })

  it.each([
    [MIDDLE, '12 October 2026', 'Teapot was captured and 1 more'],
    [
      MIDDLE + 1,
      '13 October 2026',
      'Last: Teapot was captured and 1 more, 12 October'
    ],
    [FIRST_DAY, '23 August 2026', 'Kettle was captured'],
    [null, 'Today', 'Last: Teapot was captured and 1 more, 12 October']
  ])('names day %s and the last change up to it', (day, date, lastChange) => {
    const {timeline} = openTimeline(day)

    expect(timeline.dateLabel()).toBe(date)
    expect(timeline.lastChange()).toBe(lastChange)
  })

  it('names the year of a last change in another year', () => {
    const {timeline} = openTimeline(null, {
      ...TIMELINE,
      today: countDayOf(1, 5, 2027)
    })

    expect(timeline.lastChange()).toBe(
      'Last: Teapot was captured and 1 more, 12 October 2026'
    )
  })

  it('has one dot for each day on which something changed', () => {
    const {timeline} = openTimeline()

    expect(timeline.changeDots()).toEqual([0, 0.5])
  })
})
