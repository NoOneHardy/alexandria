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
  protected readonly proposals = signal<Proposal[] | null>(null)
  protected readonly loadFailed = signal(false)
  protected readonly decisionRefusal = signal<DecisionRefusal | null>(null)

  constructor() {
    void this.loadProposals()
  }

  protected readonly approveProposal = ({
    proposalId,
    ...approval
  }: ApproveProposal): Promise<boolean> =>
    this.decide(proposalId, () =>
      this.proposalsService.approve(proposalId, approval)
    )

  protected readonly rejectProposal = ({
    proposalId,
    ...rejection
  }: RejectProposal): Promise<boolean> =>
    this.decide(proposalId, () =>
      this.proposalsService.reject(proposalId, rejection)
    )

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
    write: () => Promise<WriteOutcome<Proposal>>
  ): Promise<boolean> {
    this.decisionRefusal.set(null)
    let outcome: WriteOutcome<Proposal>
    try {
      outcome = await write()
    } catch {
      this.decisionRefusal.set('failed')
      return false
    }
    if (outcome.status === 'saved') {
      this.proposals.update(
        (open) => open?.filter(({id}) => id !== proposalId) ?? null
      )
      return true
    }
    // Decided elsewhere or turned stale meanwhile, so it is no longer open,
    // and its card leaves with the button that had the focus.
    this.decisionRefusal.set('overtaken')
    await this.loadProposals()
    this.focusHeading()
    return false
  }

  private async loadProposals(): Promise<void> {
    const loadNumber = ++this.latestLoadNumber
    try {
      const proposals = await this.proposalsService.listOpen()
      if (loadNumber !== this.latestLoadNumber) return
      this.proposals.set(proposals)
      this.loadFailed.set(false)
    } catch {
      if (loadNumber === this.latestLoadNumber) this.loadFailed.set(true)
    }
  }
}
