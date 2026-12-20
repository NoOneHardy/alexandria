export class IdeaMergedError extends Error {
  override name = 'IdeaMergedError'
  statusCode = 409

  constructor(ideaId: string, mergedIntoTitle: string) {
    super(
      `The Idea ${ideaId} was merged into "${mergedIntoTitle}", so it can only be deleted`
    )
  }
}
