export class IdeaGraduatedError extends Error {
  override name = 'IdeaGraduatedError'
  statusCode = 409

  constructor(ideaId: string) {
    super(
      `The Idea ${ideaId} has Graduated, so its stage and Idea Type can no longer change`
    )
  }
}
