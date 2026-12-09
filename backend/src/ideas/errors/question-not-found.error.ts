export class QuestionNotFoundError extends Error {
  override name = 'QuestionNotFoundError'
  statusCode = 404

  constructor(ideaId: string, questionId: string) {
    super(`The Idea ${ideaId} has no Question with the id ${questionId}`)
  }
}
