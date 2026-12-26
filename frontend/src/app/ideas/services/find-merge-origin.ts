import type {Idea} from '@alexandria/common/idea-schema'
import type {MergeOrigin} from '../models/merge-origin'

const IDEA_LIST: MergeOrigin = {
  title: 'Ideas',
  address: ['/ideas'],
  isIdea: false
}

/** Where a Merge leads back to: the Idea with this ID, or the list. */
export function findMergeOrigin(
  from: string,
  ideas: readonly Idea[]
): MergeOrigin {
  const idea = ideas.find(({id}) => id === from)
  return idea === undefined
    ? IDEA_LIST
    : {title: idea.title, address: ['/ideas', idea.id], isIdea: true}
}
