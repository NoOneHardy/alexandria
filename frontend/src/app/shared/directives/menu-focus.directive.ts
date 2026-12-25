import {
  afterNextRender,
  Directive,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  Injector,
  input
} from '@angular/core'
import type {ClosableMenu} from '../models/closable-menu'

/**
 * Keeps the focus when the menu of this button closes. Angular Material moves
 * the focus to the first entry once the menu has rendered, even when it was
 * closed before that, and the focus would then be lost with the menu. So it
 * goes back to where the closed menu took it from.
 */
@Directive({selector: '[alxMenuFocus]'})
export class MenuFocusDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  private readonly document = inject(DOCUMENT)
  private readonly injector = inject(Injector)
  readonly menu = input.required<ClosableMenu>({alias: 'alxMenuFocus'})

  constructor() {
    effect((onCleanup) => {
      const menu = this.menu()
      const subscription = menu.closed.subscribe(() => {
        this.returnFocusFrom(menu)
      })
      onCleanup(() => {
        subscription.unsubscribe()
      })
    })
  }

  private returnFocusFrom(menu: ClosableMenu): void {
    const panel = this.document.getElementById(menu.panelId)
    if (panel === null) return
    let returnTo: HTMLElement = this.host.nativeElement
    const rememberFocus = ({relatedTarget}: FocusEvent): void => {
      if (relatedTarget instanceof HTMLElement) returnTo = relatedTarget
    }
    panel.addEventListener('focusin', rememberFocus, {once: true})
    // Registered after the menu's own move, so it runs after it.
    afterNextRender(
      () => {
        panel.removeEventListener('focusin', rememberFocus)
        if (panel.contains(this.document.activeElement)) returnTo.focus()
      },
      {injector: this.injector}
    )
  }
}
