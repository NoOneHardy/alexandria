import {
  afterNextRender,
  Component,
  type ElementRef,
  inject,
  Injector,
  signal,
  viewChild
} from '@angular/core'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {RejectProposal} from '@alexandria/common/reject-proposal-schema'
import {ProposalListComponent} from '../../../shared/components/proposal-list/proposal-list.component'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import type {SaveResult} from '../../../shared/models/save-result'
import type {TitleTakenOutcome} from '../../../shared/models/title-taken-outcome'
import type {WriteOutcome} from '../../../shared/models/write-outcome'
import {ProposalsService} from '../../../shared/services/proposals.service'
import type {DecisionRefusal} from '../../models/decision-refusal'

@Component({
  selector: 'alx-open-proposals',
  imports: [PageFocusDirective, ProposalListComponent],
  templateUrl: './open-proposals.component.html',
  styleUrl: './open-proposals.component.scss'
})
export class OpenProposalsComponent {
  private readonly proposalsService = inject(ProposalsService)
  private readonly injector = inject(Injector)
  private readonly heading =
    viewChild.required<ElementRef<HTMLHeadingElement>>('heading')
  private latestLoadNumber = 0
  private readonly decidedIds = new Set<string>()
  protected readonly proposals = signal<Proposal[] | null>(null)
  protected readonly loadFailed = signal(false)
  protected readonly refreshFailed = signal(false)
  protected readonly decisionRefusal = signal<DecisionRefusal | null>(null)

  constructor() {
    void this.loadProposals()
  }

  protected readonly approveProposal = async ({
    proposalId,
    ...approval
  }: ApproveProposal): Promise<SaveResult> => {
    const result = await this.decide(proposalId, () =>
      this.proposalsService.approve(proposalId, approval)
    )
    // The change turned other Proposals for the same Ideas stale.
    if (result === 'saved') void this.loadProposals(this.refreshFailed)
    return result
  }

  protected readonly rejectProposal = async ({
    proposalId,
    ...rejection
  }: RejectProposal): Promise<boolean> =>
    (await this.decide(proposalId, () =>
      this.proposalsService.reject(proposalId, rejection)
    )) === 'saved'

  protected focusHeading(): void {
    afterNextRender(
      () => {
        this.heading().nativeElement.focus()
      },
      {injector: this.injector}
    )
  }

  private async decide(
    proposalId: string,
    write: () => Promise<WriteOutcome<Proposal> | TitleTakenOutcome>
  ): Promise<SaveResult> {
    this.decisionRefusal.set(null)
    let outcome: WriteOutcome<Proposal> | TitleTakenOutcome
    try {
      outcome = await write()
    } catch {
      this.decisionRefusal.set('failed')
      return 'not-saved'
    }
    if (outcome.status === 'saved') {
      this.decidedIds.add(proposalId)
      this.proposals.update(
        (open) => open?.filter(({id}) => id !== proposalId) ?? null
      )
      return 'saved'
    }
    if (outcome.status === 'title-taken') return 'title-taken'
    // Decided elsewhere or turned stale meanwhile, so it is no longer open,
    // and its card leaves with the button that had the focus.
    this.decisionRefusal.set('overtaken')
    await this.loadProposals()
    this.focusHeading()
    return 'not-saved'
  }

  private async loadProposals(failed = this.loadFailed): Promise<void> {
    const loadNumber = ++this.latestLoadNumber
    this.refreshFailed.set(false)
    try {
      const proposals = await this.proposalsService.listOpen()
      if (loadNumber !== this.latestLoadNumber) return
      // A load can be read before a decision that was saved since.
      this.proposals.set(proposals.filter(({id}) => !this.decidedIds.has(id)))
      this.loadFailed.set(false)
    } catch {
      if (loadNumber === this.latestLoadNumber) failed.set(true)
    }
  }
}
