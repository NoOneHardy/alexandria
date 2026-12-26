import type {MergeIdeasDraft} from '@alexandria/common/merge-ideas-draft-schema'

export interface UnfinishedMerge {
  /** The Idea or the Proposal the Merge was started from, as `buildMergeAddress` takes it. */
  mergeId: string
  draft: MergeIdeasDraft
}
