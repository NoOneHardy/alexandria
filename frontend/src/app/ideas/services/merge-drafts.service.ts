import {inject, Injectable} from '@angular/core'
import {
  type MergeIdeasDraft,
  mergeIdeasDraftSchema
} from '@alexandria/common/merge-ideas-draft-schema'
import {DraftService} from '../../shared/services/draft.service'
import type {UnfinishedMerge} from '../models/unfinished-merge'

const MERGE_KEY_PREFIX = 'merge:'

/** The unfinished Merges by hand, one for each Idea a Merge was started from. */
@Injectable({providedIn: 'root'})
export class MergeDraftsService {
  private readonly drafts = inject(DraftService)

  read(startIdeaId: string): MergeIdeasDraft | null {
    const kept = this.drafts.read(MERGE_KEY_PREFIX + startIdeaId)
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
  keep(startIdeaId: string, draft: MergeIdeasDraft): void {
    if (this.isStarted(draft)) {
      this.drafts.keep(MERGE_KEY_PREFIX + startIdeaId, JSON.stringify(draft))
    } else {
      this.discard(startIdeaId)
    }
  }

  discard(startIdeaId: string): void {
    this.drafts.discard(MERGE_KEY_PREFIX + startIdeaId)
  }

  /** The unfinished Merges that an Idea is part of. */
  listWith(ideaId: string): UnfinishedMerge[] {
    return this.drafts
      .listKeys()
      .filter((key) => key.startsWith(MERGE_KEY_PREFIX))
      .flatMap((key) => {
        const startIdeaId = key.slice(MERGE_KEY_PREFIX.length)
        const draft = this.read(startIdeaId)
        return draft?.ideas.some(({id}) => id === ideaId) === true
          ? [{startIdeaId, draft}]
          : []
      })
  }
}
