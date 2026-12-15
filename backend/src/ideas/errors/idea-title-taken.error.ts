export class IdeaTitleTakenError extends Error {
  override name = 'IdeaTitleTakenError'
  statusCode = 409
  readonly ideaId: string

  constructor(title: string, ideaId: string) {
    super(`The Idea ${ideaId} already has the Title "${title}"; choose another`)
    this.ideaId = ideaId
  }
}
