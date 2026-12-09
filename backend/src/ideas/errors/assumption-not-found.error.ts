export class AssumptionNotFoundError extends Error {
  override name = 'AssumptionNotFoundError'
  statusCode = 404

  constructor(ideaId: string, assumptionId: string) {
    super(`The Idea ${ideaId} has no Assumption with the id ${assumptionId}`)
  }
}
