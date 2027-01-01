import {effect} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {NEVER, concat, of, throwError} from 'rxjs'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {PressService} from './press.service'

describe('PressService', () => {
  let press: PressService

  beforeEach(() => {
    vi.useFakeTimers()
    press = TestBed.inject(PressService)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it.each(['pointerup', 'pointercancel'])(
    'holds a press until the click after %s is over',
    (end) => {
      expect(press.held()).toBe(false)

      document.dispatchEvent(new PointerEvent('pointerdown'))
      expect(press.held()).toBe(true)

      document.dispatchEvent(new PointerEvent(end))
      expect(press.held()).toBe(true)

      vi.runAllTimers()
      expect(press.held()).toBe(false)
    }
  )

  it('notices a press whose event is stopped on its way up', () => {
    const button = document.body.appendChild(document.createElement('button'))
    button.addEventListener('pointerdown', (event) => {
      event.stopPropagation()
    })

    button.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}))

    expect(press.held()).toBe(true)
    button.remove()
  })

  it('leaves out the other mouse buttons', () => {
    document.dispatchEvent(new PointerEvent('pointerdown', {button: 2}))

    expect(press.held()).toBe(false)
  })

  it('passes an answer on at once while nothing is pressed', () => {
    const received: string[] = []
    press.holdAnswer(of('answer')).subscribe((answer) => received.push(answer))

    expect(received).toEqual(['answer'])
  })

  it('holds an answer and a failure back until the press is over', () => {
    const received: string[] = []
    document.dispatchEvent(new PointerEvent('pointerdown'))
    press.holdAnswer(of('answer')).subscribe((answer) => received.push(answer))
    press
      .holdAnswer(throwError(() => 'failure'))
      .subscribe({error: (failure: string) => received.push(failure)})
    expect(received).toEqual([])

    document.dispatchEvent(new PointerEvent('pointerup'))
    expect(received).toEqual([])

    vi.advanceTimersByTime(0)
    expect(received).toEqual(['answer', 'failure'])
  })

  it('holds an answer back for a second at most', () => {
    const received: string[] = []
    document.dispatchEvent(new PointerEvent('pointerdown'))
    press.holdAnswer(of('answer')).subscribe((answer) => received.push(answer))

    vi.advanceTimersByTime(999)
    expect(received).toEqual([])

    vi.advanceTimersByTime(1)
    expect(received).toEqual(['answer'])
  })

  it('passes everything a request brings on within that second, and its end', () => {
    const received: string[] = []
    document.dispatchEvent(new PointerEvent('pointerdown'))
    press.holdAnswer(of('sent', 'answer')).subscribe({
      next: (event) => received.push(event),
      complete: () => received.push('end')
    })

    vi.advanceTimersByTime(1_000)

    expect(received).toEqual(['sent', 'answer', 'end'])
  })

  it('passes an answer on once, when nothing is pressed any more', () => {
    const heldOnArrival: boolean[] = []
    const startPress = () => {
      document.dispatchEvent(new PointerEvent('pointerdown'))
    }
    const release = () => {
      document.dispatchEvent(new PointerEvent('pointerup'))
      vi.advanceTimersByTime(0)
    }
    startPress()
    press.holdAnswer(concat(of('answer'), NEVER)).subscribe(() => {
      heldOnArrival.push(press.held())
    })
    release()
    startPress()
    release()

    expect(heldOnArrival).toEqual([false])
  })

  it('holds the press of a finger until its click, which comes after the release', () => {
    document.dispatchEvent(new PointerEvent('pointerdown'))
    document.dispatchEvent(
      new PointerEvent('pointerup', {pointerType: 'touch'})
    )
    vi.advanceTimersByTime(300)
    expect(press.held()).toBe(true)

    document.dispatchEvent(new MouseEvent('click'))
    expect(press.held()).toBe(true)

    vi.advanceTimersByTime(0)
    expect(press.held()).toBe(false)
  })

  it('ends the press of a finger that brings no click', () => {
    document.dispatchEvent(new PointerEvent('pointerdown'))
    document.dispatchEvent(
      new PointerEvent('pointerup', {pointerType: 'touch'})
    )

    vi.advanceTimersByTime(400)

    expect(press.held()).toBe(false)
  })

  it('holds a press that begins before the last one is over', () => {
    document.dispatchEvent(new PointerEvent('pointerdown'))
    document.dispatchEvent(new PointerEvent('pointerup'))
    document.dispatchEvent(new PointerEvent('pointerdown'))

    vi.advanceTimersByTime(500)

    expect(press.held()).toBe(true)
  })

  it('doesn’t send a request of an effect again with every press', () => {
    let requests = 0
    TestBed.runInInjectionContext(() => {
      effect(() => {
        requests++
        press.holdAnswer(of('answer')).subscribe()
      })
    })
    TestBed.tick()

    document.dispatchEvent(new PointerEvent('pointerdown'))
    TestBed.tick()

    expect(requests).toBe(1)
  })
})
