export class IdeaNotFoundError extends Error {
  override name = 'IdeaNotFoundError'
  statusCode = 404

  constructor(ideaId: string) {
    super(`No Idea has the id ${ideaId}`)
  }
}
