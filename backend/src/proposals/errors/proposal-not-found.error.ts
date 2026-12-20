export class ProposalNotFoundError extends Error {
  override name = 'ProposalNotFoundError'
  statusCode = 404

  constructor(proposalId: string) {
    super(`No Proposal has the id ${proposalId}`)
  }
}
