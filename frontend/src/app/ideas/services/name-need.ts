import type {Idea} from '@alexandria/common/idea-schema'
import type {IdeaNeed} from '../../shared/models/idea-need'
import {buildMergeProposalAddress} from '../../shared/services/build-merge-proposal-address'
import {joinTitles} from '../../shared/services/join-titles'
import type {NamedNeed} from '../models/named-need'

/**
 * A decision is called after its Idea and leads there. A Merge is called after
 * all its Ideas and leads to where they are compared.
 */
export function nameNeed(
  idea: Pick<Idea, 'id' | 'title'>,
  need: IdeaNeed | null
): NamedNeed {
  const [merge] = need?.kind === 'merge' ? need.proposals : []
  return merge === undefined
    ? {title: idea.title, address: ['/ideas', idea.id]}
    : {
        title: joinTitles(merge.originals.map(({title}) => title)),
        address: buildMergeProposalAddress(merge.id)
      }
}
