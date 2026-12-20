import {Directive, ElementRef, afterNextRender, inject} from '@angular/core'

@Directive({selector: '[alxAutofocus]'})
export class AutofocusDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  constructor() {
    afterNextRender(() => {
      this.host.nativeElement.focus()
    })
  }
}
