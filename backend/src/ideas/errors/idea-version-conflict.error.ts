export class IdeaVersionConflictError extends Error {
  override name = 'IdeaVersionConflictError'
  statusCode = 409

  constructor() {
    super('The Idea changed since it was read; read it again and retry')
  }
}
