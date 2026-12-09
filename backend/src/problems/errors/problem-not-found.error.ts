export class ProblemNotFoundError extends Error {
  override name = 'ProblemNotFoundError'
  statusCode = 404
  readonly problemIds: string[]

  constructor(problemIds: string[]) {
    super(`No Problem has the id ${problemIds.join(', ')}`)
    this.problemIds = problemIds
  }
}
