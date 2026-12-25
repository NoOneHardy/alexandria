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
    expect(labelDay(2026, 10, 29, 12)).toBe('Nov 29, 2026')
  })
})
