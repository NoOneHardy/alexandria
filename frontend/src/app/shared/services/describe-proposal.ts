import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'

/** Says in a few words what is proposed. */
export function describeProposal(proposal: Proposal): string {
  return proposal.kind === proposalKindSchema.enum.merge
    ? `Merge into “${proposal.title}”`
    : `New Core Statement for “${proposal.ideaTitle}”`
}
