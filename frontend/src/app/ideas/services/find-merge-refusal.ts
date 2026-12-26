import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {isMergeableIdea} from '@alexandria/common/is-mergeable-idea'
import {isMergedOriginal} from '@alexandria/common/is-merged-original'

/** Why an Idea can't be merged, or null when it can. */
export function findMergeRefusal(idea: Idea): string | null {
  if (isMergeableIdea(idea)) return null
  if (isMergedOriginal(idea)) return 'Already merged'
  return idea.stage === ideaStageSchema.enum.graduated
    ? 'Graduated, so it can’t be merged'
    : 'Type Other, so it can’t be merged'
}
