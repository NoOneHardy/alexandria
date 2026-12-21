import {
  Directive,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  inject,
  input
} from '@angular/core'

@Directive({selector: '[alxAutofocus]'})
export class AutofocusDirective {
  readonly alxAutofocus = input(true, {transform: booleanAttribute})
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  constructor() {
    afterNextRender(() => {
      if (this.alxAutofocus()) this.host.nativeElement.focus()
    })
  }
}
