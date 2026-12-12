// A taken Title is a 409 like a stale write, but the person renames rather
// than reloads, so it is told apart before the versioned write sees it.
export class TitleTakenError extends Error {
  override name = 'TitleTakenError'
  readonly ideaId: string

  constructor(ideaId: string) {
    super(`The Idea ${ideaId} already has the Title`)
    this.ideaId = ideaId
  }
}
