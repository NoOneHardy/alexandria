import {DestroyRef, Directive, ElementRef, inject} from '@angular/core'
import {MessageService} from '../services/message.service'

/**
 * Marks what the message with Undo must never lie on when it appears, such as
 * the button for the next stage: the page scrolls until it stands above.
 */
@Directive({selector: '[alxClearOfMessage]'})
export class ClearOfMessageDirective {
  constructor() {
    const stopKeepingClear = inject(MessageService).keepClear(
      inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
    )
    inject(DestroyRef).onDestroy(stopKeepingClear)
  }
}
