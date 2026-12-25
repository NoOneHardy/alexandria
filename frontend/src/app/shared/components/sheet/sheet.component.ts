import {OverlayContainer} from '@angular/cdk/overlay'
import {
  afterNextRender,
  Component,
  DestroyRef,
  DOCUMENT,
  inject,
  input,
  output,
  TemplateRef,
  viewChild
} from '@angular/core'
import {
  MatDialog,
  MatDialogConfig,
  type MatDialogRef
} from '@angular/material/dialog'
import {filter, fromEvent, merge} from 'rxjs'
import {SheetService} from '../../services/sheet.service'

/**
 * A short task over the current screen: a sheet on the phone, a dialog on the
 * desktop. It stands open as long as it exists. Its content is laid out with
 * the `alx-sheet-*` classes.
 */
@Component({
  selector: 'alx-sheet',
  templateUrl: './sheet.component.html'
})
export class SheetComponent {
  private readonly dialog = inject(MatDialog)
  private readonly sheets = inject(SheetService)
  private readonly document = inject(DOCUMENT)
  private readonly overlays = inject(OverlayContainer)
  private readonly destroyRef = inject(DestroyRef)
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
    const config = new MatDialogConfig()
    config.ariaLabelledBy = this.labelledBy()
    config.ariaDescribedBy = this.describedBy()
    config.panelClass = 'alx-sheet'
    // The sheet follows its address, so nothing but a navigation closes it.
    config.disableClose = true
    config.closeOnNavigation = false
    config.exitAnimationDuration = 0
    const opened = this.dialog.open(this.content(), config)
    const escapes = opened
      .keydownEvents()
      .pipe(filter(({key, isComposing}) => key === 'Escape' && !isComposing))
      .subscribe(() => {
        this.escaped.emit()
      })
    opened.afterOpened().subscribe(() => {
      this.opened.emit()
    })
    const stopFollowing = this.followVisibleArea()
    this.destroyRef.onDestroy(() => {
      escapes.unsubscribe()
      stopFollowing()
      this.closeAndReturnFocus(opened)
    })
  }

  private closeAndReturnFocus(opened: MatDialogRef<unknown>): void {
    opened.afterClosed().subscribe(() => {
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
