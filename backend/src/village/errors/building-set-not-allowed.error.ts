export class BuildingSetNotAllowedError extends Error {
  override name = 'BuildingSetNotAllowedError'
  statusCode = 409

  constructor(ideaId: string) {
    super(
      `The Idea ${ideaId} is of type Other, so it takes no Custom Building Set`
    )
  }
}
