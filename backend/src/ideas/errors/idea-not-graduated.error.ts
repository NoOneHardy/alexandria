export class IdeaNotGraduatedError extends Error {
  override name = 'IdeaNotGraduatedError'
  statusCode = 409

  constructor(ideaId: string) {
    super(
      `The Idea ${ideaId} has not Graduated, so it can't take a Hand-off Brief yet`
    )
  }
}
