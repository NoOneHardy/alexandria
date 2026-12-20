export class ProposalAlreadyDecidedError extends Error {
  override name = 'ProposalAlreadyDecidedError'
  statusCode = 409

  constructor(proposalId: string, decision: 'approved' | 'rejected') {
    super(`The Proposal ${proposalId} was already ${decision}`)
  }
}
