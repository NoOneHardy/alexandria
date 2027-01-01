import {TestBed} from '@angular/core/testing'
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
})
