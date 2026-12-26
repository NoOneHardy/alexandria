import {inject, Injectable, signal} from '@angular/core'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import {coreStatementSchema} from '@alexandria/common/core-statement-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {RejectProposal} from '@alexandria/common/reject-proposal-schema'
import {DraftService} from '../../shared/services/draft.service'
import {MessageService} from '../../shared/services/message.service'
import type {SaveResult} from '../../shared/models/save-result'
import type {WriteOutcome} from '../../shared/models/write-outcome'
import type {OvertakenProposal} from '../models/overtaken-proposal'
import {IdeaFormsService} from './idea-forms.service'
import {OvertakenProposalsService} from './overtaken-proposals.service'
import type {TitleTakenOutcome} from '../../shared/models/title-taken-outcome'
import {ProposalsService} from '../../shared/services/proposals.service'
import {IdeaActionsService} from './idea-actions.service'
import {IdeaWritesService} from './idea-writes.service'

const {merge, 'core-statement-rewrite': rewrite} = proposalKindSchema.enum

/** The open Proposals of the Idea shown and what the person decides on them. */
@Injectable()
export class IdeaDecisionsService {
  private readonly proposalsService = inject(ProposalsService)
  private readonly messages = inject(MessageService)
  private readonly forms = inject(IdeaFormsService)
  private readonly drafts = inject(DraftService)
  private readonly overtakenService = inject(OvertakenProposalsService)
  private readonly writes = inject(IdeaWritesService)
  private readonly actions = inject(IdeaActionsService)
  readonly proposals = signal<Proposal[]>([])

  readonly overtakenProposals = this.overtakenService.proposals

  readonly approveProposal = async (
    decision: ApproveProposal
  ): Promise<SaveResult> => {
    const {proposalId, ...approval} = decision
    const approvalKey = this.forms.buildApprovalKey(proposalId)
    if (this.forms.isWaitingAtButton(approvalKey)) return 'not-saved'
    const before = this.writes.idea()
    const proposal = this.proposals().find(({id}) => id === proposalId)
    const decide = () =>
      this.decide(proposalId, () =>
        this.proposalsService.approve(proposalId, approval)
      )
    const result = await (proposal?.kind === rewrite &&
    approval.coreStatement === undefined
      ? this.writes.send(
          () => this.approveProposal(decision),
          decide,
          approvalKey
        )
      : decide())
    if (
      result === 'saved' &&
      before?.id === this.writes.ideaId() &&
      proposal?.kind === rewrite
    ) {
      this.offerOldCoreStatement(
        before,
        approval.coreStatement ?? proposal.coreStatement
      )
    }
    return result
  }

  private offerOldCoreStatement(before: Idea, approved: string): void {
    const text = 'Proposal approved'
    if (approved === before.coreStatement) {
      this.messages.show({text})
      return
    }
    this.writes.showWithUndo(
      before,
      text,
      () => this.restoreCoreStatement(before.coreStatement),
      {
        label: 'Restore old text',
        undoneText:
          'The old Core Statement is back. The Proposal stays decided.'
      }
    )
  }

  private async restoreCoreStatement(coreStatement: string): Promise<boolean> {
    // The page then still has the version from before the approval, which the
    // backend would refuse.
    if (this.writes.refreshFailed()) await this.writes.view.refreshAfterSave()
    if (this.writes.refreshFailed()) return false
    return this.writes.send(
      () => this.restoreCoreStatement(coreStatement),
      () => this.actions.saveCoreStatement(coreStatement)
    )
  }

  readonly rejectProposal = async ({
    proposalId,
    ...rejection
  }: RejectProposal): Promise<boolean> => {
    const ideaId = this.writes.ideaId()
    const isRewrite = this.proposals().some(
      ({id, kind}) => id === proposalId && kind === rewrite
    )
    const result = await this.decide(proposalId, () =>
      this.proposalsService.reject(proposalId, rejection)
    )
    if (result === 'saved' && isRewrite && ideaId === this.writes.ideaId()) {
      this.messages.show({text: 'Proposal rejected'})
    }
    return result === 'saved'
  }

  private async decide(
    proposalId: string,
    write: () => Promise<WriteOutcome<Proposal> | TitleTakenOutcome>
  ): Promise<SaveResult> {
    const ideaId = this.writes.ideaId()
    const isMerge = this.proposals().some(
      ({id, kind}) => id === proposalId && kind === merge
    )
    const outcome = await this.writes.attemptWrite(
      write,
      isMerge
        ? undefined
        : () => {
            this.overtakenService.addRefused(proposalId)
          }
    )
    if (outcome === null) {
      if (this.overtakenService.isRefused(proposalId)) {
        await this.showAsOvertaken(proposalId)
      }
      return 'not-saved'
    }
    if (outcome.status === 'title-taken') return 'title-taken'
    this.overtakenService.discardWritten(proposalId)
    this.removeProposal(proposalId)
    await this.writes.view.refreshAfterSave()
    if (ideaId === this.writes.ideaId()) this.writes.view.focusIfLost()
    return 'saved'
  }

  private async showAsOvertaken(proposalId: string): Promise<void> {
    const ideaId = this.writes.ideaId()
    this.removeProposal(proposalId)
    await this.writes.view.reload()
    if (ideaId === this.writes.ideaId()) this.writes.view.focusIfLost()
  }

  /** Shows the open Proposals as they were just read, or null when that failed. */
  showProposals(proposals: Proposal[] | null): void {
    // The ones shown before may have been decided or turned stale since.
    this.proposals.set(proposals ?? [])
    this.overtakenService.showOvertaken(proposals)
  }

  /** For another Idea. */
  startOver(): void {
    this.proposals.set([])
    this.overtakenService.startOver()
  }

  private removeProposal(proposalId: string): void {
    this.proposals.update((open) => open.filter(({id}) => id !== proposalId))
  }

  readonly useWrittenText = async (
    overtaken: OvertakenProposal
  ): Promise<void> => {
    const {written} = overtaken
    if (written === null) return
    const saved = await this.writes.send(
      () => this.useWrittenText(overtaken),
      () =>
        written.form === 'edit'
          ? this.useAsCoreStatement(written.text)
          : this.actions.addNote(written.text)
    )
    if (saved) this.closeOvertaken(overtaken)
  }

  private async useAsCoreStatement(text: string): Promise<boolean> {
    if (coreStatementSchema.safeParse(text).success) {
      return this.actions.rewriteCoreStatement(text)
    }
    // Too long to be saved as it is, which the form says and lets correct.
    const formKey = this.forms.buildKey('core-statement')
    if (this.forms.isOpen(formKey) || this.drafts.read(formKey) !== null) {
      this.messages.show({
        text: 'Save or discard the Core Statement you are writing first'
      })
      return false
    }
    this.drafts.keep(formKey, text)
    this.forms.open(formKey, this.writes.view.coreStatementOpenerId)
    return true
  }

  readonly closeOvertaken = (overtaken: OvertakenProposal): void => {
    this.overtakenService.close(overtaken)
    this.writes.view.focusIfLost()
  }
}
