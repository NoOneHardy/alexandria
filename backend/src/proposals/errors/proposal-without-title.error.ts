export class ProposalWithoutTitleError extends Error {
  override name = 'ProposalWithoutTitleError'
  statusCode = 400

  constructor(proposalId: string) {
    super(
      `The Proposal ${proposalId} rewrites a Core Statement, so it has no Title to edit`
    )
  }
}
