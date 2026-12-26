/** Where a Merge Proposal is compared and decided. */
export function buildMergeProposalAddress(
  proposalId: string
): readonly string[] {
  return ['/ideas/merge-proposals', proposalId]
}
