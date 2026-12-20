export class ProblemStillLinkedError extends Error {
  override name = 'ProblemStillLinkedError'
  statusCode = 409

  constructor() {
    super(
      'Ideas are still linked to the Problem; unlink them first, or delete those that were merged, which can no longer be unlinked'
    )
  }
}
