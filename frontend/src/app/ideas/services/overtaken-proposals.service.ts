import {inject, Injectable, signal} from '@angular/core'
import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {isMergedOriginal} from '@alexandria/common/is-merged-original'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {DraftService} from '../../shared/services/draft.service'
import type {OvertakenProposal} from '../models/overtaken-proposal'
import type {ProposalForm} from '../../shared/models/proposal-form'
import {IdeaFormsService} from './idea-forms.service'

const {'core-statement-proposal-approved': approvedKind} =
  contributionKindSchema.enum
const PROPOSAL_FORMS: readonly ProposalForm[] = ['edit', 'reject']

/**
 * The Core Statement Proposals of the Idea shown that were overtaken while the
 * person decided them: one whose decision was refused, and one that left with
 * text written for it. The Idea's page provides it beside `IdeaFormsService`.
 */
@Injectable()
export class OvertakenProposalsService {
  private readonly drafts = inject(DraftService)
  private readonly forms = inject(IdeaFormsService)
  private readonly shownProposals = signal<OvertakenProposal[]>([])
  private readonly refusedIds = new Set<string>()
  readonly proposals = this.shownProposals.asReadonly()

  /** For another Idea. */
  startOver(): void {
    this.refusedIds.clear()
    this.shownProposals.set([])
  }

  /** Shown from the next `showOvertaken` on. */
  addRefused(proposalId: string): void {
    this.refusedIds.add(proposalId)
  }

  isRefused(proposalId: string): boolean {
    return this.refusedIds.has(proposalId)
  }

  /**
   * Compares with the Idea and its open Proposals as they were just read. With
   * null, when these could not be read, only the refused ones are sure to be
   * overtaken.
   */
  showOvertaken(idea: Idea, openProposals: Proposal[] | null): void {
    const openIds = new Set(openProposals?.map(({id}) => id))
    const written = this.forms
      .listProposalIds(this.drafts.listKeys())
      .filter((proposalId) =>
        openProposals === null
          ? this.refusedIds.has(proposalId)
          : !openIds.has(proposalId)
      )
      .flatMap((proposalId) => this.findWritten(idea, proposalId))
    const writtenIds = new Set(written.map(({proposalId}) => proposalId))
    const refused = [...this.refusedIds]
      .filter((proposalId) => !writtenIds.has(proposalId))
      .map((proposalId) => ({
        proposalId,
        explanation: explainOvertaking(idea, proposalId),
        written: null
      }))
    this.shownProposals.set([...refused, ...written])
  }

  /** Closes the notice, which discards what was written for it. */
  close(closed: OvertakenProposal): void {
    this.refusedIds.delete(closed.proposalId)
    if (closed.written !== null) this.drafts.discard(closed.written.formKey)
    this.shownProposals.update((shown) =>
      shown.filter(
        ({proposalId, written}) =>
          proposalId !== closed.proposalId ||
          written?.form !== closed.written?.form
      )
    )
  }

  /** For a Proposal the person decided: nothing written for it is needed. */
  discardWritten(proposalId: string): void {
    for (const form of PROPOSAL_FORMS) {
      this.drafts.discard(this.forms.buildProposalKey(proposalId, form))
    }
  }

  private findWritten(idea: Idea, proposalId: string): OvertakenProposal[] {
    return PROPOSAL_FORMS.flatMap((form) => {
      const formKey = this.forms.buildProposalKey(proposalId, form)
      const text = this.drafts.read(formKey)?.trim()
      return text === undefined || text === ''
        ? []
        : [
            {
              proposalId,
              explanation: explainOvertaking(idea, proposalId),
              written: {form, formKey, text}
            }
          ]
    })
  }
}

function explainOvertaking(idea: Idea, proposalId: string): string {
  const decision = idea.contributions.find(
    ({decidedProposal}) => decidedProposal?.id === proposalId
  )
  if (decision === undefined) {
    return isMergedOriginal(idea)
      ? 'This Idea was merged meanwhile, so this Proposal can no longer be decided.'
      : 'The Core Statement changed meanwhile, so this Proposal can no longer be decided.'
  }
  const decided = decision.kind === approvedKind ? 'approved' : 'rejected'
  return `${decision.accountName} ${decided} this Proposal meanwhile, so it can no longer be decided.`
}
