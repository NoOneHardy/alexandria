export class IdeaNotMergeableError extends Error {
  override name = 'IdeaNotMergeableError'
  statusCode = 409

  constructor(ideaId: string) {
    super(
      `The Idea ${ideaId} is of type Other or has Graduated, so it cannot be merged`
    )
  }
}
