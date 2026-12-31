import {CdkMenuTrigger} from '@angular/cdk/menu'
import type {ConnectedPosition} from '@angular/cdk/overlay'
import {
  Directive,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  input
} from '@angular/core'

const GAP_TO_BUTTON = 4
// How far the button of an alx-item hangs over the edge of its row.
const ROW_OVERHANG = 8
// How far a menu goes past its button towards the edge of the phone.
const PAST_BUTTON_OFFSET = 88
const BELOW_BUTTON: ConnectedPosition[] = [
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
const BELOW_ROW_BUTTON = BELOW_BUTTON.map((position) => ({
  ...position,
  offsetX: -ROW_OVERHANG,
  offsetY:
    position.overlayY === 'top'
      ? GAP_TO_BUTTON - ROW_OVERHANG
      : ROW_OVERHANG - GAP_TO_BUTTON
}))
const OVER_BUTTON: ConnectedPosition[] = [
  {
    originX: 'start',
    originY: 'top',
    overlayX: 'start',
    overlayY: 'top',
    offsetY: -GAP_TO_BUTTON
  },
  {
    originX: 'start',
    originY: 'bottom',
    overlayX: 'start',
    overlayY: 'bottom',
    offsetY: GAP_TO_BUTTON
  }
]
const PAST_BUTTON = BELOW_BUTTON.map((position) => ({
  ...position,
  offsetX: PAST_BUTTON_OFFSET
}))
const POSITIONS = {
  'below-button': BELOW_BUTTON,
  'in-row': BELOW_ROW_BUTTON,
  'over-button': OVER_BUTTON,
  'past-button': PAST_BUTTON
}

/**
 * Opens the menu in the given template below its button, aligned to the
 * button's right edge. The menu is a `cdkMenu` with the class `alx-menu`, which
 * brings the keyboard and gives the focus back to the button. Its entries are
 * buttons, also those that open a page: on a link the CDK closes the menu at
 * Space without following it.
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
  /**
   * Where the menu opens: `in-row` for a button in an alx-item, whose edge it
   * keeps to, `over-button` to lie over the button from its left edge, and
   * `past-button` to go on past its right edge.
   */
  readonly menuPlace = input<keyof typeof POSITIONS>('below-button')

  constructor() {
    effect(() => {
      this.trigger.menuPosition = POSITIONS[this.menuPlace()]
    })
    // A press on the button closes the menu without giving the focus back.
    this.trigger.closed.subscribe(() => {
      const menu = this.trigger.getMenu()?.nativeElement
      if (menu?.contains(this.document.activeElement)) {
        this.button.nativeElement.focus()
      }
    })
  }
}
