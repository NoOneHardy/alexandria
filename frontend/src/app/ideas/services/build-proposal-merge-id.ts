import {PROPOSAL_MERGE_ID_PREFIX} from './proposal-merge-id-prefix'

/**
 * Names the Merge by hand that was started from a Merge Proposal. One started
 * from an Idea goes by the ID of that Idea.
 */
export function buildProposalMergeId(proposalId: string): string {
  return PROPOSAL_MERGE_ID_PREFIX + proposalId
}
