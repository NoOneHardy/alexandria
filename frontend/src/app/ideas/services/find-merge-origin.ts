import type {Idea} from '@alexandria/common/idea-schema'
import {FROM_PROPOSALS} from '../../shared/services/from-proposals'
import type {MergeOrigin} from '../models/merge-origin'

const IDEA_LIST: MergeOrigin = {
  title: 'Ideas',
  address: ['/ideas'],
  isIdea: false
}

const PROPOSALS: MergeOrigin = {
  title: 'Proposals',
  address: ['/proposals'],
  isIdea: false
}

/**
 * Where a Merge leads back to: the Idea with this ID, the Proposals, or the
 * list of Ideas.
 */
export function findMergeOrigin(
  from: string | undefined,
  ideas: readonly Idea[]
): MergeOrigin {
  if (from === FROM_PROPOSALS) return PROPOSALS
  const idea = ideas.find(({id}) => id === from)
  return idea === undefined
    ? IDEA_LIST
    : {title: idea.title, address: ['/ideas', idea.id], isIdea: true}
}
