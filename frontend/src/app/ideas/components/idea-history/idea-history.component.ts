import {Dialog} from '@angular/cdk/dialog'
import {createGlobalPositionStrategy} from '@angular/cdk/overlay'
import {
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  viewChild
} from '@angular/core'
import {MatButton} from '@angular/material/button'
import type {Contribution} from '@alexandria/common/contribution-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {listHistory} from '../../services/list-history'
import {HISTORY_TITLE_ID} from '../history-panel/history-title-id'
import {HistoryPanelComponent} from '../history-panel/history-panel.component'

/** The button that opens the History, with how many changes it holds. */
@Component({
  selector: 'alx-idea-history',
  imports: [IconComponent, MatButton],
  templateUrl: './idea-history.component.html',
  styleUrl: './idea-history.component.scss'
})
export class IdeaHistoryComponent {
  private readonly dialog = inject(Dialog)
  private readonly injector = inject(Injector)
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
      positionStrategy: createGlobalPositionStrategy(this.injector).right(),
      ariaLabelledBy: HISTORY_TITLE_ID,
      // Safari doesn't focus a button that is clicked, so it is named here.
      restoreFocus: returnFocusTo
    })
  }
}
