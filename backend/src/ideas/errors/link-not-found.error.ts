export class LinkNotFoundError extends Error {
  override name = 'LinkNotFoundError'
  statusCode = 404

  constructor(ideaId: string, linkId: string) {
    super(`The Idea ${ideaId} has no Link with the id ${linkId}`)
  }
}
