import type {Idea} from '@alexandria/common/idea-schema'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'

/** The Ideas a Merge Proposal would merge, without those that are gone. */
export function findOriginals(
  {originals}: Pick<MergeProposal, 'originals'>,
  ideas: readonly Idea[]
): Idea[] {
  return originals.flatMap(({id}) => ideas.find((idea) => idea.id === id) ?? [])
}
