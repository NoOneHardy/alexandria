import {inject, Injectable} from '@angular/core'
import {mergeIdeasDraftSchema} from '@alexandria/common/merge-ideas-draft-schema'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import {DraftService} from '../../shared/services/draft.service'
import type {MergeTexts} from '../models/merge-texts'

const mergeTextsSchema = mergeIdeasDraftSchema.pick({
  title: true,
  coreStatement: true
})

/** What the person changed of Merge Proposals they haven't decided yet. */
@Injectable({providedIn: 'root'})
export class MergeEditsService {
  private readonly drafts = inject(DraftService)

  read(proposalId: string): MergeTexts | null {
    const kept = this.drafts.read(this.buildEditKey(proposalId))
    return kept === null
      ? null
      : (mergeTextsSchema.safeParse(JSON.parse(kept)).data ?? null)
  }

  /** Texts that are as proposed aren't kept. */
  keep(proposal: MergeProposal, {title, coreStatement}: MergeTexts): void {
    if (title === proposal.title && coreStatement === proposal.coreStatement) {
      this.discardTexts(proposal.id)
    } else {
      this.drafts.keep(
        this.buildEditKey(proposal.id),
        JSON.stringify({title, coreStatement})
      )
    }
  }

  /** Names the texts of a Proposal among all forms. */
  buildEditKey(proposalId: string): string {
    return `${proposalId}:edit`
  }

  /** Names the form for the reason why a Proposal is rejected. */
  buildRejectKey(proposalId: string): string {
    return `${proposalId}:reject`
  }

  /** The reason the person had begun to write, or null without one. */
  readRejectionReason(proposalId: string): string | null {
    const reason = this.drafts.read(this.buildRejectKey(proposalId))?.trim()
    return reason === undefined || reason === '' ? null : reason
  }

  /** For a Proposal the person decided: nothing written for it is needed. */
  discardAll(proposalId: string): void {
    this.discardTexts(proposalId)
    this.drafts.discard(this.buildRejectKey(proposalId))
  }

  private discardTexts(proposalId: string): void {
    this.drafts.discard(this.buildEditKey(proposalId))
  }
}
