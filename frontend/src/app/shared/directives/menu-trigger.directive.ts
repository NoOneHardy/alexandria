import {CdkMenuTrigger} from '@angular/cdk/menu'
import type {ConnectedPosition} from '@angular/cdk/overlay'
import {
  booleanAttribute,
  Directive,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  type OnInit
} from '@angular/core'

const GAP_TO_BUTTON = 4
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
export class MenuTriggerDirective implements OnInit {
  private readonly trigger = inject(CdkMenuTrigger)
  private readonly button = inject<ElementRef<HTMLElement>>(ElementRef)
  private readonly document = inject(DOCUMENT)
  /** The menu lies over its button instead, from the button's left edge. */
  readonly menuOverButton = input(false, {transform: booleanAttribute})

  constructor() {
    // A press on the button closes the menu without giving the focus back.
    this.trigger.closed.subscribe(() => {
      const menu = this.trigger.getMenu()?.nativeElement
      if (menu?.contains(this.document.activeElement)) {
        this.button.nativeElement.focus()
      }
    })
  }

  ngOnInit(): void {
    this.trigger.menuPosition = this.menuOverButton()
      ? OVER_BUTTON
      : BELOW_BUTTON
  }
}
