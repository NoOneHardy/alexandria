import type {DialogRef} from '@angular/cdk/dialog'
import {
  Component,
  provideZonelessChangeDetection,
  TemplateRef,
  viewChild
} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {RoutedDialogService} from './routed-dialog.service'

@Component({template: '<ng-template><p>A form</p></ng-template>'})
class DialogContentComponent {
  readonly content = viewChild.required(TemplateRef)
}

describe('RoutedDialogService', () => {
  let leave: ReturnType<typeof vi.fn<() => void>>
  let opened: DialogRef
  let closed: ReturnType<typeof vi.fn<() => void>>

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()]
    })
    const fixture = TestBed.createComponent(DialogContentComponent)
    leave = vi.fn()
    closed = vi.fn()
    opened = TestBed.inject(RoutedDialogService).open(
      fixture.componentInstance.content(),
      leave,
      {}
    )
    opened.closed.subscribe(closed)
  })

  afterEach(() => {
    opened.close()
  })

  function pressEscape(init: KeyboardEventInit = {}): void {
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- the CDK reads the key from it
    const escape: KeyboardEventInit = {key: 'Escape', keyCode: 27}
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', {...escape, bubbles: true, ...init})
    )
  }

  it('leaves its address on Escape and stays open until that has happened', () => {
    pressEscape()

    expect(leave).toHaveBeenCalledOnce()
    expect(closed).not.toHaveBeenCalled()
  })

  it('leaves Escape to an input method that is composing a character', () => {
    pressEscape({isComposing: true})

    expect(leave).not.toHaveBeenCalled()
  })

  it('stays open when the page beside it is pressed', () => {
    opened.overlayRef.backdropElement?.click()

    expect(opened.overlayRef.backdropElement).not.toBeNull()
    expect(leave).not.toHaveBeenCalled()
    expect(closed).not.toHaveBeenCalled()
  })
})
