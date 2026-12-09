export class UnknownProblemIdsError extends Error {
  override name = 'UnknownProblemIdsError'
  statusCode = 400

  constructor(problemIds: string[]) {
    super(`No Problem has the id ${problemIds.join(', ')}`)
  }
}
