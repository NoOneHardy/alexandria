export class ProblemVersionConflictError extends Error {
  override name = 'ProblemVersionConflictError'
  statusCode = 409

  constructor() {
    super('The Problem changed since it was read; read it again and retry')
  }
}
