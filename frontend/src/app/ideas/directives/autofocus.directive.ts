import {
  Directive,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  inject,
  input
} from '@angular/core'

@Directive({selector: '[alxAutofocus]'})
export class AutofocusDirective {
  readonly alxAutofocus = input(true, {transform: booleanAttribute})
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  constructor() {
    afterRenderEffect(() => {
      if (this.alxAutofocus()) this.host.nativeElement.focus()
    })
  }
}
