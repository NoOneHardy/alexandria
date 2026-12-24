export class BuildingSetNotStoredError extends Error {
  override name = 'BuildingSetNotStoredError'

  constructor(cause: unknown) {
    super(
      "Alexandria could not store the models, so nothing changed; its operator finds the reason in the backend's log",
      {cause}
    )
  }
}
