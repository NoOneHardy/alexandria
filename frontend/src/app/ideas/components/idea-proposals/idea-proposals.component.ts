import {Component, computed, input, output, viewChildren} from '@angular/core'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import type {CoreStatementProposal} from '@alexandria/common/core-statement-proposal-schema'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {RejectProposal} from '@alexandria/common/reject-proposal-schema'
import type {SaveResult} from '../../../shared/models/save-result'
import type {OvertakenProposal} from '../../models/overtaken-proposal'
import {CoreStatementProposalComponent} from '../core-statement-proposal/core-statement-proposal.component'
import {IdeaMergeProposalComponent} from '../idea-merge-proposal/idea-merge-proposal.component'
import {OvertakenProposalComponent} from '../overtaken-proposal/overtaken-proposal.component'

const {merge, 'core-statement-rewrite': rewrite} = proposalKindSchema.enum

/**
 * The open Proposals of the Idea shown: new Core Statements with their decision,
 * Merges with the way to theirs, and the ones overtaken while the person was at
 * them.
 */
@Component({
  selector: 'alx-idea-proposals',
  imports: [
    CoreStatementProposalComponent,
    IdeaMergeProposalComponent,
    OvertakenProposalComponent
  ],
  templateUrl: './idea-proposals.component.html',
  styleUrl: './idea-proposals.component.scss'
})
export class IdeaProposalsComponent {
  readonly ideaId = input.required<string>()
  readonly readOnly = input.required<boolean>()
  readonly proposals = input.required<Proposal[]>()
  readonly overtakenProposals = input.required<OvertakenProposal[]>()
  readonly coreStatement = input.required<string>()
  readonly graduated = input.required<boolean>()
  readonly approveProposal =
    input.required<(approval: ApproveProposal) => Promise<SaveResult>>()
  readonly rejectProposal =
    input.required<(rejection: RejectProposal) => Promise<boolean>>()
  readonly useWrittenText =
    input.required<(overtaken: OvertakenProposal) => Promise<void>>()
  readonly overtakenClosed = output<OvertakenProposal>()
  protected readonly coreStatementProposals = computed(() =>
    this.proposals().filter(
      (proposal): proposal is CoreStatementProposal => proposal.kind === rewrite
    )
  )
  protected readonly mergeProposals = computed(() =>
    this.proposals().filter(
      (proposal): proposal is MergeProposal => proposal.kind === merge
    )
  )
  private readonly shownCoreStatementProposals = viewChildren(
    CoreStatementProposalComponent
  )
  /** Whether a decision is in view, whose button is then the filled one. */
  readonly asksForDecision = computed(
    () =>
      this.mergeProposals().length > 0 ||
      this.shownCoreStatementProposals().some((proposal) => proposal.shown())
  )

  /** Leads to the first new Core Statement from elsewhere. */
  focusFirst(): void {
    this.shownCoreStatementProposals()[0]?.focusHeading()
  }
}
