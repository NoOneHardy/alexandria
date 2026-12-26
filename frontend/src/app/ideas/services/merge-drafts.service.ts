import type {Idea} from '@alexandria/common/idea-schema'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import type {MergeTexts} from '../models/merge-texts'
import {buildProposalMergeId} from './build-proposal-merge-id'
import {inject, Injectable} from '@angular/core'
import {
  type MergeIdeasDraft,
  mergeIdeasDraftSchema
} from '@alexandria/common/merge-ideas-draft-schema'
import {Subject} from 'rxjs'
import {DraftService} from '../../shared/services/draft.service'
import type {UnfinishedMerge} from '../models/unfinished-merge'

const MERGE_KEY_PREFIX = 'merge:'

/**
 * The unfinished Merges by hand, one for each Idea or Proposal a Merge was
 * started from.
 */
@Injectable({providedIn: 'root'})
export class MergeDraftsService {
  private readonly drafts = inject(DraftService)
  private readonly restorations = new Subject<string>()
  /** Emits the ID of a Merge that was brought back as it was. */
  readonly restored = this.restorations.asObservable()

  read(mergeId: string): MergeIdeasDraft | null {
    const kept = this.drafts.read(MERGE_KEY_PREFIX + mergeId)
    if (kept === null) return null
    // An update of the app may have changed what a draft holds.
    return mergeIdeasDraftSchema.safeParse(JSON.parse(kept)).data ?? null
  }

  /** Whether there is anything to come back to, more than an opened view. */
  isStarted({ideas, title, coreStatement, ideaType}: MergeIdeasDraft): boolean {
    return (
      ideas.length > 1 ||
      title.trim() !== '' ||
      coreStatement.trim() !== '' ||
      ideaType !== null
    )
  }

  /** A Merge that was only opened isn't kept. */
  keep(mergeId: string, draft: MergeIdeasDraft): void {
    if (this.isStarted(draft)) {
      this.drafts.keep(MERGE_KEY_PREFIX + mergeId, JSON.stringify(draft))
    } else {
      this.discard(mergeId)
    }
  }

  /**
   * Copies a Merge Proposal into a Merge by hand. One started from it before
   * goes on instead, with the texts the person has `edited` on the Proposal
   * since. Also returns that Merge as it was when this replaced its texts.
   */
  startFromProposal(
    proposal: MergeProposal,
    originals: readonly Idea[],
    edited: MergeTexts | null
  ): {mergeId: string; replaced: MergeIdeasDraft | null} {
    const mergeId = buildProposalMergeId(proposal.id)
    const known = this.read(mergeId)
    const {title, coreStatement} = edited ?? known ?? proposal
    this.keep(mergeId, {
      ideas: known?.ideas ?? originals.map(({id, title}) => ({id, title})),
      ideaType: known === null ? proposal.ideaType : known.ideaType,
      title,
      coreStatement
    })
    const isReplaced =
      known !== null &&
      (known.title !== title || known.coreStatement !== coreStatement)
    return {mergeId, replaced: isReplaced ? known : null}
  }

  /** Brings a Merge back as it was, also while its view is open. */
  restore(mergeId: string, draft: MergeIdeasDraft): void {
    this.keep(mergeId, draft)
    this.restorations.next(mergeId)
  }

  discard(mergeId: string): void {
    this.drafts.discard(MERGE_KEY_PREFIX + mergeId)
  }

  /** The unfinished Merges that an Idea is part of. */
  listWith(ideaId: string): UnfinishedMerge[] {
    return this.drafts
      .listKeys()
      .filter((key) => key.startsWith(MERGE_KEY_PREFIX))
      .flatMap((key) => {
        const mergeId = key.slice(MERGE_KEY_PREFIX.length)
        const draft = this.read(mergeId)
        return draft?.ideas.some(({id}) => id === ideaId) === true
          ? [{mergeId, draft}]
          : []
      })
  }
}
