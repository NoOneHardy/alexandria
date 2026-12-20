export class IdeaLinkedToItselfError extends Error {
  override name = 'IdeaLinkedToItselfError'
  statusCode = 400

  constructor(ideaId: string) {
    super(`The Idea ${ideaId} cannot be linked to itself`)
  }
}
