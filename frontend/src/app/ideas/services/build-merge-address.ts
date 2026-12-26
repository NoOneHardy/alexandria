import {buildMergeProposalAddress} from '../../shared/services/build-merge-proposal-address'
import {PROPOSAL_MERGE_ID_PREFIX} from './proposal-merge-id-prefix'

/** Where a Merge by hand is, by the Idea or the Proposal it was started from. */
export function buildMergeAddress(mergeId: string): readonly string[] {
  return mergeId.startsWith(PROPOSAL_MERGE_ID_PREFIX)
    ? [
        ...buildMergeProposalAddress(
          mergeId.slice(PROPOSAL_MERGE_ID_PREFIX.length)
        ),
        'by-hand'
      ]
    : ['/ideas', mergeId, 'merge']
}
