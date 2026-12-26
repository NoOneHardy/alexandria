import type {Idea} from '@alexandria/common/idea-schema'
import type {IdeaNeed} from '../../shared/models/idea-need'
import type {NamedNeed} from '../models/named-need'

const titleList = new Intl.ListFormat('en-GB', {type: 'conjunction'})

/**
 * A decision is called after its Idea and leads there. A Merge is called after
 * all its Ideas and is decided among the Proposals.
 */
export function nameNeed(
  idea: Pick<Idea, 'id' | 'title'>,
  need: IdeaNeed | null
): NamedNeed {
  const [merge] = need?.kind === 'merge' ? need.proposals : []
  return merge === undefined
    ? {title: idea.title, address: ['/ideas', idea.id]}
    : {
        title: titleList.format(merge.originals.map(({title}) => title)),
        address: ['/proposals']
      }
}
