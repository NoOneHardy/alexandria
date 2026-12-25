import {Component} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {provideRouter, Router} from '@angular/router'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {MessageService} from './message.service'

@Component({template: ''})
class EmptyPageComponent {}

describe('MessageService', () => {
  let messages: MessageService

  beforeEach(() => {
    vi.useFakeTimers()
    TestBed.configureTestingModule({
      providers: [provideRouter([{path: '**', component: EmptyPageComponent}])]
    })
    messages = TestBed.inject(MessageService)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function showMovedWithUndo(undo = () => Promise.resolve(true)): void {
    messages.show({text: 'Moved to Shaped', undo: {run: undo}})
  }

  it('keeps a message with Undo for 20 seconds', () => {
    showMovedWithUndo()

    vi.advanceTimersByTime(19_999)
    expect(messages.message()?.text).toBe('Moved to Shaped')

    vi.advanceTimersByTime(1)
    expect(messages.message()).toBeNull()
  })

  it('keeps a message without Undo for 9 seconds', () => {
    messages.show({text: 'Scale is now Small'})

    vi.advanceTimersByTime(8_999)
    expect(messages.message()?.text).toBe('Scale is now Small')

    vi.advanceTimersByTime(1)
    expect(messages.message()).toBeNull()
  })

  it('keeps a message with actions for 20 seconds', () => {
    messages.show({
      text: '“Kettle” is captured as a Spark',
      actions: [{label: 'Open the Idea', run: () => undefined}]
    })

    vi.advanceTimersByTime(19_999)
    expect(messages.message()).not.toBeNull()

    vi.advanceTimersByTime(1)
    expect(messages.message()).toBeNull()
  })

  it('keeps a message that stays until the next one', () => {
    messages.show({text: 'Still capturing “Kettle” …', stays: true})
    vi.advanceTimersByTime(60_000)
    expect(messages.message()?.text).toBe('Still capturing “Kettle” …')

    messages.show({text: '“Kettle” was not captured'})
    vi.advanceTimersByTime(9_000)
    expect(messages.message()).toBeNull()
  })

  it('shows a message about the next page once that page is open', async () => {
    const navigation = TestBed.inject(Router).navigateByUrl('/ideas')
    const shown = messages.showAfterNavigation({text: 'Captured'})
    expect(messages.message()).toBeNull()

    await navigation
    await shown

    expect(messages.message()?.text).toBe('Captured')
  })

  it('shows what was kept for after the login in the app loaded next, once', async () => {
    messages.keepForAfterLogin('“Kettle” was not captured')
    for (const expected of ['“Kettle” was not captured', undefined]) {
      TestBed.resetTestingModule()
      TestBed.configureTestingModule({providers: [provideRouter([])]})
      const loadedAnew = TestBed.inject(MessageService)
      await vi.advanceTimersByTimeAsync(0)
      expect(loadedAnew.message()?.text).toBe(expected)
    }
  })

  it('shows such a message at once when no page is opening', async () => {
    await messages.showAfterNavigation({text: 'Captured'})

    expect(messages.message()?.text).toBe('Captured')
  })

  it.each(['focus', 'pointer'] as const)(
    'keeps a message while the %s holds it and for its whole time again afterwards',
    (holder) => {
      showMovedWithUndo()
      vi.advanceTimersByTime(15_000)

      messages.hold(holder)
      vi.advanceTimersByTime(60_000)
      expect(messages.message()).not.toBeNull()

      messages.release(holder)
      vi.advanceTimersByTime(19_999)
      expect(messages.message()).not.toBeNull()
      vi.advanceTimersByTime(1)
      expect(messages.message()).toBeNull()
    }
  )

  it('never closes a focused message, also when the pointer comes and goes', () => {
    showMovedWithUndo()
    messages.hold('focus')
    messages.hold('pointer')

    messages.release('pointer')
    vi.advanceTimersByTime(60_000)

    expect(messages.message()).not.toBeNull()
  })

  it('keeps a message that replaces a held one', () => {
    showMovedWithUndo()
    messages.hold('pointer')

    messages.show({text: 'Undone'})
    vi.advanceTimersByTime(60_000)

    expect(messages.message()).toEqual({text: 'Undone'})
  })

  it('lets the message after a dismissed one close, though nothing was released', () => {
    showMovedWithUndo()
    messages.hold('pointer')
    messages.dismiss()

    messages.show({text: 'Shelved'})
    vi.advanceTimersByTime(9_000)

    expect(messages.message()).toBeNull()
  })

  it('leaves the time of a message alone when something is released that never held it', () => {
    showMovedWithUndo()
    vi.advanceTimersByTime(15_000)

    messages.release('pointer')
    vi.advanceTimersByTime(5_000)

    expect(messages.message()).toBeNull()
  })

  it('gives a new message its own time, whatever was left of the one before', () => {
    showMovedWithUndo()
    vi.advanceTimersByTime(15_000)

    messages.show({text: 'Shelved', undo: {run: () => Promise.resolve(true)}})
    vi.advanceTimersByTime(19_999)

    expect(messages.message()?.text).toBe('Shelved')
  })

  it('closes the message when the page is left', async () => {
    showMovedWithUndo()

    await TestBed.inject(Router).navigateByUrl('/ideas')

    expect(messages.message()).toBeNull()
  })

  it('takes the change back and says so', async () => {
    const undo = vi.fn(() => Promise.resolve(true))
    showMovedWithUndo(undo)

    await messages.undo()

    expect(undo).toHaveBeenCalledOnce()
    expect(messages.message()).toEqual({text: 'Undone'})
  })

  it('says what the change itself wants said once it is taken back', async () => {
    messages.show({
      text: 'Proposal approved',
      undo: {
        label: 'Restore old text',
        undoneText: 'The old Core Statement is back.',
        run: () => Promise.resolve(true)
      }
    })

    await messages.undo()

    expect(messages.message()).toEqual({
      text: 'The old Core Statement is back.'
    })
  })

  it('says nothing when the change could not be taken back', async () => {
    showMovedWithUndo(() => Promise.resolve(false))

    await messages.undo()

    expect(messages.message()).toBeNull()
  })

  it('takes a change back only once', async () => {
    const undo = vi.fn(() => Promise.resolve(true))
    showMovedWithUndo(undo)

    await Promise.all([messages.undo(), messages.undo()])

    expect(undo).toHaveBeenCalledOnce()
  })

  it('takes nothing back once the message has closed', async () => {
    const undo = vi.fn(() => Promise.resolve(true))
    showMovedWithUndo(undo)
    messages.dismiss()

    await messages.undo()

    expect(undo).not.toHaveBeenCalled()
  })
})
