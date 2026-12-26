import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {DayLabelPipe} from './day-label.pipe'

describe('DayLabelPipe', () => {
  const pipe = new DayLabelPipe()

  beforeEach(() => {
    vi.useFakeTimers({now: new Date(2026, 11, 13, 9, 30)})
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function labelDay(...date: [number, number, number, number]): string {
    return pipe.transform(new Date(...date).toISOString())
  }

  it('calls the day it is today, from its first hour on', () => {
    expect(labelDay(2026, 11, 13, 9)).toBe('today')
    expect(labelDay(2026, 11, 13, 0)).toBe('today')
  })

  it('calls a time ahead of this clock today', () => {
    expect(labelDay(2026, 11, 14, 1)).toBe('today')
  })

  it('goes by the calendar, not by 24 hours', () => {
    expect(labelDay(2026, 11, 12, 23)).toBe('yesterday')
    expect(labelDay(2026, 11, 11, 23)).toBe('2 days ago')
  })

  it('counts the days for two weeks and then gives the date', () => {
    expect(labelDay(2026, 10, 30, 12)).toBe('13 days ago')
    expect(labelDay(2026, 10, 29, 12)).toBe('29 Nov 2026')
  })

  it('puts only a date into a sentence with "on"', () => {
    const label = (...date: [number, number, number]) =>
      pipe.transform(new Date(...date).toISOString(), 'in-sentence')

    expect(label(2026, 11, 3)).toBe('10 days ago')
    expect(label(2026, 9, 7)).toBe('on 7 Oct 2026')
  })
})
