import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'

/** The proposed Merges that an Idea is part of. */
export function listMergesOf(
  ideaId: string,
  proposals: readonly Proposal[]
): MergeProposal[] {
  return proposals.filter(
    (proposal): proposal is MergeProposal =>
      proposal.kind === proposalKindSchema.enum.merge &&
      proposal.originals.some(({id}) => id === ideaId)
  )
}
