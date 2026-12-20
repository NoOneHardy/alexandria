export class ProposalStaleError extends Error {
  override name = 'ProposalStaleError'
  statusCode = 409

  constructor(proposalId: string) {
    super(
      `The Proposal ${proposalId} is stale: its Idea was deleted or merged, or its Core Statement changed since`
    )
  }
}
