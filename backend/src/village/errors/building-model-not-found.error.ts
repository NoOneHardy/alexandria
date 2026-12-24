export class BuildingModelNotFoundError extends Error {
  override name = 'BuildingModelNotFoundError'
  statusCode = 404

  constructor(modelHash: string) {
    super(`No Custom Building Set holds a model with the hash ${modelHash}`)
  }
}
