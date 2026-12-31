import {Dialog} from '@angular/cdk/dialog'
import {
  afterRenderEffect,
  Component,
  computed,
  DOCUMENT,
  ElementRef,
  inject,
  viewChild
} from '@angular/core'
import {MessageService} from '../../services/message.service'
import {IconComponent} from '../icon/icon.component'

const GAP_ABOVE_MESSAGE = 12

/**
 * Shows the message of `MessageService` at the bottom of the screen, once for
 * the whole app. Ctrl+Z presses its Undo, and it keeps clear of the elements
 * `MessageService` lists.
 */
@Component({
  selector: 'alx-message',
  imports: [IconComponent],
  templateUrl: './message.component.html',
  styleUrl: './message.component.scss',
  host: {
    role: 'status',
    '[class.alx-message-shown]': 'messages.message() !== null',
    '[class.alx-message-with-actions]': 'offersSeveral()',
    '(document:keydown)': 'undoFromKeyboard($event)',
    '(mouseenter)': 'holdOrRelease($event)',
    '(mouseleave)': 'holdOrRelease($event)',
    '(focusin)': 'holdOrRelease($event)',
    '(focusout)': 'holdOrRelease($event)'
  }
})
export class MessageComponent {
  protected readonly messages = inject(MessageService)
  // A single action has room beside the text, also on the phone.
  protected readonly offersSeveral = computed(
    () => (this.messages.message()?.actions?.length ?? 0) > 1
  )
  private readonly dialog = inject(Dialog)
  private readonly document = inject(DOCUMENT)
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  private readonly bar = viewChild<ElementRef<HTMLElement>>('bar')

  constructor() {
    afterRenderEffect(() => {
      // A message that replaces another one keeps the bar, so the message
      // itself says when to look again.
      const bar = this.messages.message() === null ? undefined : this.bar()
      if (bar === undefined) return
      this.releaseLostFocus()
      this.scrollClearOf(bar.nativeElement)
    })
  }

  protected undoFromKeyboard(event: KeyboardEvent): void {
    if (
      !(event.ctrlKey || event.metaKey) ||
      event.shiftKey ||
      event.key.toLowerCase() !== 'z' ||
      isTextField(event.target) ||
      // What a dialog covers is out of reach until it closes.
      this.dialog.openDialogs.length > 0 ||
      this.messages.message()?.undo === undefined
    ) {
      return
    }
    event.preventDefault()
    void this.messages.undo()
  }

  protected takeAction(run: () => void): void {
    this.messages.dismiss()
    run()
  }

  // The message stays open while the pointer or the focus is on it.
  protected holdOrRelease({type}: Event): void {
    switch (type) {
      case 'mouseenter':
        this.messages.hold('pointer')
        break
      case 'mouseleave':
        this.messages.release('pointer')
        break
      case 'focusin':
        this.messages.hold('focus')
        break
      case 'focusout':
        this.messages.release('focus')
        break
    }
  }

  // A button that leaves with its message, as Undo does once pressed, tells
  // of no focus leaving.
  private releaseLostFocus(): void {
    if (!this.host.nativeElement.contains(this.document.activeElement)) {
      this.messages.release('focus')
    }
  }

  private scrollClearOf(bar: HTMLElement): void {
    const window = this.document.defaultView
    if (window === null) return
    const barTop = bar.getBoundingClientRect().top
    const covered = this.messages
      .listElementsToKeepClear()
      .map((element) => element.getBoundingClientRect())
      .filter(({top}) => top < window.innerHeight)
      .map(({bottom}) => bottom - barTop + GAP_ABOVE_MESSAGE)
      .filter((distance) => distance > 0)
    if (covered.length > 0) window.scrollBy({top: Math.max(...covered)})
  }
}

function isTextField(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    target.closest('input, textarea, select, [contenteditable]') !== null
  )
}
