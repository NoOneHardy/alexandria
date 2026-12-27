import {Dialog} from '@angular/cdk/dialog'
import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {MessageService} from '../../services/message.service'
import {ConfirmDialogComponent} from '../confirm-dialog/confirm-dialog.component'
import {MessageComponent} from './message.component'

interface MessageBar {
  undoFromKeyboard: (event: KeyboardEvent) => void
  holdOrRelease: (event: Event) => void
  offersSeveral: Signal<boolean>
  takeAction: (run: () => void) => void
}

describe('MessageComponent', () => {
  let fixture: ComponentFixture<MessageComponent>
  let bar: MessageBar
  let messages: MessageService
  let undo: ReturnType<typeof vi.fn<() => Promise<boolean>>>

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideRouter([])]})
    fixture = TestBed.createComponent(MessageComponent)
    bar = fixture.componentInstance as unknown as MessageBar
    messages = TestBed.inject(MessageService)
    undo = vi.fn(() => Promise.resolve(true))
    messages.show({text: 'Moved to Shaped', undo: {run: undo}})
  })

  function pressOn(
    target: HTMLElement,
    key: Partial<KeyboardEventInit>
  ): KeyboardEvent {
    document.body.append(target)
    const event = new KeyboardEvent('keydown', {
      key: 'z',
      bubbles: true,
      cancelable: true,
      ...key
    })
    target.addEventListener('keydown', (pressed) => {
      bar.undoFromKeyboard(pressed)
    })
    target.dispatchEvent(event)
    target.remove()
    return event
  }

  it.each([{ctrlKey: true}, {metaKey: true}])(
    'takes the change back on Z with %o, in place of the browser',
    (modifier) => {
      const event = pressOn(document.createElement('button'), modifier)

      expect(undo).toHaveBeenCalledOnce()
      expect(event.defaultPrevented).toBe(true)
    }
  )

  it.each(['input', 'textarea', 'select'])(
    'leaves Ctrl+Z in a %s to the text being typed',
    (field) => {
      const event = pressOn(document.createElement(field), {ctrlKey: true})

      expect(undo).not.toHaveBeenCalled()
      expect(event.defaultPrevented).toBe(false)
    }
  )

  it.each([{}, {ctrlKey: true, shiftKey: true}, {ctrlKey: true, key: 'y'}])(
    'takes nothing back on another key: %o',
    (key) => {
      pressOn(document.createElement('button'), key)

      expect(undo).not.toHaveBeenCalled()
    }
  )

  it('leaves Ctrl+Z to the browser when the message offers no Undo', () => {
    messages.show({text: 'Scale is now Small'})

    const event = pressOn(document.createElement('button'), {ctrlKey: true})

    expect(event.defaultPrevented).toBe(false)
  })

  it('leaves Ctrl+Z alone while a dialog lies over the page', () => {
    const dialog = TestBed.inject(Dialog)
    const opened = dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete “Kettle”?',
        message: 'This can’t be undone.',
        confirmLabel: 'Delete for good',
        cancelLabel: 'Keep it',
        deletes: true
      }
    })

    const event = pressOn(document.createElement('button'), {ctrlKey: true})

    expect(undo).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(false)
    opened.close()
  })

  it('closes the message when one of its actions is taken', () => {
    const open = vi.fn()

    bar.takeAction(open)

    expect(open).toHaveBeenCalledOnce()
    expect(messages.message()).toBeNull()
  })

  it('puts the actions on a line of their own only when there are several', () => {
    const action = {label: 'Next Idea', run: vi.fn()}
    messages.show({text: 'Graduated', actions: [action]})
    expect(bar.offersSeveral()).toBe(false)

    messages.show({text: 'Graduated', actions: [action, action]})
    expect(bar.offersSeveral()).toBe(true)
  })

  describe('while the message has the focus or the pointer', () => {
    beforeEach(() => {
      vi.useFakeTimers()
      messages.show({text: 'Moved to Shaped', undo: {run: undo}})
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    function tell(event: string): void {
      bar.holdOrRelease(new Event(event))
    }

    it.each([
      {enters: 'focusin', leaves: 'focusout'},
      {enters: 'mouseenter', leaves: 'mouseleave'}
    ])(
      'stays open from $enters until $leaves, then for its whole time',
      ({enters, leaves}) => {
        tell(enters)
        vi.advanceTimersByTime(60_000)
        expect(messages.message()).not.toBeNull()

        tell(leaves)
        vi.advanceTimersByTime(19_999)
        expect(messages.message()).not.toBeNull()
        vi.advanceTimersByTime(1)
        expect(messages.message()).toBeNull()
      }
    )

    it('stays open with the focus on it when the pointer leaves', () => {
      tell('focusin')
      tell('mouseenter')

      tell('mouseleave')
      vi.advanceTimersByTime(60_000)

      expect(messages.message()).not.toBeNull()
    })

    it('stays open under the pointer when the focus leaves', () => {
      tell('mouseenter')
      tell('focusin')

      tell('focusout')
      vi.advanceTimersByTime(60_000)

      expect(messages.message()).not.toBeNull()
    })
  })
})
