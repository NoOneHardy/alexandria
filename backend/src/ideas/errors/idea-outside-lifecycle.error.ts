export class IdeaOutsideLifecycleError extends Error {
  override name = 'IdeaOutsideLifecycleError'
  statusCode = 409

  constructor(ideaId: string) {
    super(`The Idea ${ideaId} is of type Other, so it has no stage to move`)
  }
}
