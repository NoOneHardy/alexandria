import type {MergeIdeasDraft} from '@alexandria/common/merge-ideas-draft-schema'

export interface UnfinishedMerge {
  /** The Idea the Merge was started from, which its address names. */
  startIdeaId: string
  draft: MergeIdeasDraft
}
