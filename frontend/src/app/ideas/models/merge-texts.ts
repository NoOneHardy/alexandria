import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'

/** What a person can change of a Merge Proposal. */
export type MergeTexts = Pick<MergeProposal, 'title' | 'coreStatement'>
