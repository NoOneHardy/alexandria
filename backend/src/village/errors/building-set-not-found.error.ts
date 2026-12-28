export class BuildingSetNotFoundError extends Error {
  override name = 'BuildingSetNotFoundError'
  statusCode = 404

  constructor(ideaId: string) {
    super(`The Idea ${ideaId} has no Custom Building Set`)
  }
}
