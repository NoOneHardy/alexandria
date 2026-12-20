import {afterNextRender, Directive, ElementRef, inject} from '@angular/core'
import {PageFocusService} from '../services/page-focus.service'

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
