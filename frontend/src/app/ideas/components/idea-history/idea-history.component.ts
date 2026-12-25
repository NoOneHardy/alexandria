import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  viewChild
} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {MatDialog} from '@angular/material/dialog'
import type {Contribution} from '@alexandria/common/contribution-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {listHistory} from '../../services/list-history'
import {HistoryPanelComponent} from '../history-panel/history-panel.component'

/** The button that opens the History, with how many changes it holds. */
@Component({
  selector: 'alx-idea-history',
  imports: [IconComponent, MatButton],
  templateUrl: './idea-history.component.html',
  styleUrl: './idea-history.component.scss'
})
export class IdeaHistoryComponent {
  private readonly dialog = inject(MatDialog)
  readonly contributions = input.required<Contribution[]>()
  protected readonly changeCount = computed(
    () => listHistory(this.contributions()).length
  )
  private readonly opener = viewChild.required<
    unknown,
    ElementRef<HTMLButtonElement>
  >('opener', {read: ElementRef})

  open(returnFocusTo: HTMLElement = this.opener().nativeElement): void {
    this.dialog.open(HistoryPanelComponent, {
      data: this.contributions,
      panelClass: 'alx-side-panel',
      position: {top: '0', right: '0'},
      width: 'min(560px, 100vw)',
      maxWidth: '100vw',
      height: '100dvh',
      // Safari doesn't focus a button that is clicked, so it is named here.
      restoreFocus: returnFocusTo
    })
  }
}
