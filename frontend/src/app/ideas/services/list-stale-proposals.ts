import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {describeProposal} from '../../shared/services/describe-proposal'
import type {StaleProposal} from '../models/stale-proposal'

const {merge} = proposalKindSchema.enum

/** The open Proposals that can no longer be decided once the Ideas are merged. */
export function listStaleProposals(
  ideaIds: readonly string[],
  openProposals: readonly Proposal[]
): StaleProposal[] {
  return openProposals
    .filter((proposal) =>
      (proposal.kind === merge
        ? proposal.originals.map(({id}) => id)
        : [proposal.ideaId]
      ).some((id) => id !== null && ideaIds.includes(id))
    )
    .map((proposal) => ({
      id: proposal.id,
      text: describeProposal(proposal),
      agentName: proposal.agentName
    }))
}
