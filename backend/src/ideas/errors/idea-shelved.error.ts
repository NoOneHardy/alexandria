export class IdeaShelvedError extends Error {
  override name = 'IdeaShelvedError'
  statusCode = 409

  constructor(ideaId: string) {
    super(`The Idea ${ideaId} is Shelved; revive it before moving its stage`)
  }
}
