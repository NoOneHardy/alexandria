import {
  Component,
  DestroyRef,
  inject,
  signal,
  type TemplateRef,
  viewChild
} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {ConfirmationService} from '../../../shared/services/confirmation.service'
import {ProposalsService} from '../../../shared/services/proposals.service'
import {SessionService} from '../../../shared/services/session.service'
import type {StaleProposal} from '../../models/stale-proposal'
import {StageLabelPipe} from '../../pipes/stage-label.pipe'
import {MergeEditsService} from '../../services/merge-edits.service'
import {listStaleProposals} from '../../services/list-stale-proposals'

/**
 * Asks before a Merge, which is final: names the Ideas it freezes and the open
 * Proposals it turns stale. It shows nothing until it is asked to `confirm`.
 */
@Component({
  selector: 'alx-merge-confirmation',
  imports: [BuildingComponent, IconComponent, IdeaBuildingPipe, StageLabelPipe],
  templateUrl: './merge-confirmation.component.html',
  styleUrl: './merge-confirmation.component.scss'
})
export class MergeConfirmationComponent {
  private readonly proposals = inject(ProposalsService)
  private readonly confirmations = inject(ConfirmationService)
  private readonly edits = inject(MergeEditsService)
  private readonly session = inject(SessionService)
  private readonly destroyRef = inject(DestroyRef)
  protected readonly originals = signal<readonly Idea[]>([])
  protected readonly staleProposals = signal<
    (StaleProposal & {hasUnfinishedEdit: boolean})[]
  >([])
  private readonly consequences =
    viewChild.required<TemplateRef<unknown>>('consequences')

  /**
   * Resolves to whether the person confirmed. The Proposal with the ID
   * `approvedId` is the one that is approved, so it isn't named as stale.
   */
  async confirm(
    originals: readonly Idea[],
    title: string,
    confirmLabel: string,
    approvedId?: string
  ): Promise<boolean> {
    // Read now, so that the confirmation names those made meanwhile, too.
    // Without the Proposals the Ideas can still be merged.
    const openProposals = await this.proposals.listOpen().catch(() => [])
    // On the login page, which is on its way then, nothing can be confirmed.
    if (this.destroyRef.destroyed || this.session.endedWithoutLogOut()) {
      return false
    }
    this.originals.set(originals)
    this.staleProposals.set(
      listStaleProposals(
        originals.map(({id}) => id),
        openProposals.filter(({id}) => id !== approvedId)
      ).map((stale) => ({
        ...stale,
        hasUnfinishedEdit: this.edits.read(stale.id) !== null
      }))
    )
    return this.confirmations.confirm({
      title: `Merge ${String(originals.length)} Ideas into “${title}”?`,
      message:
        'These Ideas will be frozen. They stay as a record that can’t be changed:',
      details: this.consequences(),
      confirmLabel,
      cancelLabel: 'Not yet',
      panelClass: 'alx-dialog-consequences',
      deletes: false
    })
  }
}
