import {DIALOG_DATA, DialogRef} from '@angular/cdk/dialog'
import {
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild
} from '@angular/core'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {joinParts} from '../../../shared/services/join-parts'
import {joinTitles} from '../../../shared/services/join-titles'
import {watchBelowSight} from '../../../shared/services/watch-below-sight'
import type {GraduationRequest} from '../../models/graduation-request'
import {GraduationLinkComponent} from '../graduation-link/graduation-link.component'
import {GRADUATION_TITLE_ID} from './graduation-title-id'

const PRESSES_IGNORED_FOR_MS = 500

/**
 * Asks before an Idea Graduates, which is final, and stays open until it is
 * known whether that worked.
 */
@Component({
  selector: 'alx-graduation-confirmation',
  imports: [GraduationLinkComponent, IconComponent],
  templateUrl: './graduation-confirmation.component.html',
  styleUrl: './graduation-confirmation.component.scss'
})
export class GraduationConfirmationComponent {
  protected readonly request = inject<GraduationRequest>(DIALOG_DATA)
  private readonly dialogRef = inject<DialogRef>(DialogRef)
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  protected readonly titleId = GRADUATION_TITLE_ID
  protected readonly looseEnds = joinParts(
    this.request.looseEnds.map(({inSentence}) => inSentence)
  )
  protected readonly staleMerges = this.request.staleMerges.map(
    ({id, originals, agentName}) => ({
      id,
      titles: joinTitles(originals.map(({title}) => title)),
      agentName
    })
  )
  protected readonly graduating = signal(false)
  private readonly openedAt = Date.now()
  private readonly end = viewChild.required<ElementRef<HTMLElement>>('end')
  /** Whether there is more to read behind the buttons. */
  protected readonly hasMoreBelow = watchBelowSight(
    computed(() => this.end().nativeElement),
    signal(this.host.nativeElement)
  )

  protected async graduate(): Promise<void> {
    // The second half of a double press on "Graduate …" lands here.
    const isTooEarly = Date.now() - this.openedAt < PRESSES_IGNORED_FOR_MS
    if (isTooEarly || this.graduating()) return
    this.graduating.set(true)
    this.dialogRef.disableClose = true
    await this.request.graduate()
    this.dialogRef.close()
  }

  protected cancel(): void {
    if (!this.graduating()) this.dialogRef.close()
  }
}
