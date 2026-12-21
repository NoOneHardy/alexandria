export class ProposalStaleError extends Error {
  override name = 'ProposalStaleError'
  statusCode = 409

  constructor(proposalId: string) {
    super(
      `The Proposal ${proposalId} is stale: an Idea it concerns changed since in a way that conflicts with it, or was merged or deleted`
    )
  }
}
