import {CdkMenuTrigger} from '@angular/cdk/menu'
import {Directive, DOCUMENT, ElementRef, inject} from '@angular/core'

const GAP_TO_BUTTON = 4

/**
 * Opens the menu in the given template below its button, aligned to the
 * button's right edge. The menu is a `cdkMenu` with the class `alx-menu`, which
 * brings the keyboard and gives the focus back to the button.
 */
@Directive({
  selector: '[alxMenuTrigger]',
  hostDirectives: [
    {
      directive: CdkMenuTrigger,
      inputs: ['cdkMenuTriggerFor: alxMenuTrigger']
    }
  ]
})
export class MenuTriggerDirective {
  private readonly trigger = inject(CdkMenuTrigger)
  private readonly button = inject<ElementRef<HTMLElement>>(ElementRef)
  private readonly document = inject(DOCUMENT)

  constructor() {
    this.trigger.menuPosition = [
      {
        originX: 'end',
        originY: 'bottom',
        overlayX: 'end',
        overlayY: 'top',
        offsetY: GAP_TO_BUTTON
      },
      {
        originX: 'end',
        originY: 'top',
        overlayX: 'end',
        overlayY: 'bottom',
        offsetY: -GAP_TO_BUTTON
      }
    ]
    // A press on the button closes the menu without giving the focus back.
    this.trigger.closed.subscribe(() => {
      const menu = this.trigger.getMenu()?.nativeElement
      if (menu?.contains(this.document.activeElement)) {
        this.button.nativeElement.focus()
      }
    })
  }
}
