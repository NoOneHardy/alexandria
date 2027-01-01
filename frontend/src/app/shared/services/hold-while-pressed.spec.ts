import {signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {expect, it} from 'vitest'
import {holdWhilePressed} from './hold-while-pressed'

it('follows a value, and only after the press when one is held', async () => {
  const text = signal('first')
  const shown = TestBed.runInInjectionContext(() => holdWhilePressed(text))
  expect(shown()).toBe('first')

  text.set('second')
  expect(shown()).toBe('second')

  document.dispatchEvent(new PointerEvent('pointerdown'))
  text.set('third')
  expect(shown()).toBe('second')

  document.dispatchEvent(new PointerEvent('pointerup'))
  await expect.poll(shown).toBe('third')
})
