import {CdkMenuTrigger} from '@angular/cdk/menu'
import {Directive, inject} from '@angular/core'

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
  constructor() {
    inject(CdkMenuTrigger).menuPosition = [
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
  }
}
