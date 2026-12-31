import type {DialogRef} from '@angular/cdk/dialog'
import {OverlayContainer} from '@angular/cdk/overlay'
import {
  afterNextRender,
  Component,
  DestroyRef,
  DOCUMENT,
  inject,
  Injector,
  input,
  output,
  TemplateRef,
  viewChild
} from '@angular/core'
import {fromEvent, merge} from 'rxjs'
import {RoutedDialogService} from '../../services/routed-dialog.service'
import {SheetService} from '../../services/sheet.service'

/**
 * A short task over the current screen: a sheet on the phone, a dialog on the
 * desktop. It stands open as long as it exists: it is a route in the shell's
 * outlet `sheet`, which `SheetService` opens and closes. Its content is laid
 * out with the `alx-sheet-*` classes.
 */
@Component({
  selector: 'alx-sheet',
  templateUrl: './sheet.component.html'
})
export class SheetComponent {
  private readonly dialogs = inject(RoutedDialogService)
  private readonly sheets = inject(SheetService)
  private readonly document = inject(DOCUMENT)
  private readonly overlays = inject(OverlayContainer)
  private readonly destroyRef = inject(DestroyRef)
  private readonly injector = inject(Injector)
  /** The ID of its heading. */
  readonly labelledBy = input.required<string>()
  /** The ID of the line that says what it still needs. */
  readonly describedBy = input.required<string>()
  readonly escaped = output()
  /** It has the focus now, so something may open over it. */
  readonly opened = output()
  private readonly content = viewChild.required(TemplateRef)

  constructor() {
    afterNextRender(() => {
      this.show()
    })
  }

  private show(): void {
    const opened = this.dialogs.open(
      this.content(),
      () => {
        this.escaped.emit()
      },
      {
        ariaLabelledBy: this.labelledBy(),
        ariaDescribedBy: this.describedBy(),
        // Its first field, also when a button stands above it.
        autoFocus: 'input',
        panelClass: 'alx-sheet'
      }
    )
    // Registered after the dialog's own move of the focus, so it runs after it.
    afterNextRender(
      () => {
        this.opened.emit()
      },
      {injector: this.injector}
    )
    const stopFollowing = this.followVisibleArea()
    this.destroyRef.onDestroy(() => {
      stopFollowing()
      this.closeAndReturnFocus(opened)
    })
  }

  private closeAndReturnFocus(opened: DialogRef): void {
    opened.closed.subscribe(() => {
      if (this.document.activeElement === this.document.body) {
        this.sheets.focusReturnTarget()
      }
    })
    opened.close()
  }

  // Safari lays the on-screen keyboard over the page instead of shrinking it,
  // so the sheet is told which part of the window can still be seen.
  private followVisibleArea(): () => void {
    const viewport = this.document.defaultView?.visualViewport
    if (!viewport) return () => undefined
    const {style} = this.overlays.getContainerElement()
    const measure = () => {
      // Zoomed in with two fingers, less is visible, but no keyboard is open.
      if (viewport.scale > 1.01) return
      style.setProperty('--alx-visible-top', `${String(viewport.offsetTop)}px`)
      style.setProperty('--alx-visible-height', `${String(viewport.height)}px`)
    }
    measure()
    const changes = merge(
      fromEvent(viewport, 'resize'),
      fromEvent(viewport, 'scroll')
    ).subscribe(measure)
    return () => {
      changes.unsubscribe()
      style.removeProperty('--alx-visible-top')
      style.removeProperty('--alx-visible-height')
    }
  }
}
