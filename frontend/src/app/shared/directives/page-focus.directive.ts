import {afterNextRender, Directive, ElementRef, inject} from '@angular/core'
import {PageFocusService} from '../services/page-focus.service'

/** Marks what takes the focus when the person goes on to its page. */
@Directive({selector: '[alxPageFocus]', host: {tabindex: '-1'}})
export class PageFocusDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  private readonly pageFocus = inject(PageFocusService)

  constructor() {
    afterNextRender(() => {
      this.pageFocus.moveAfterPageChange(this.host.nativeElement)
    })
  }
}
