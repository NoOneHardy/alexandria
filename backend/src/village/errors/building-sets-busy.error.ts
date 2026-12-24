export class BuildingSetsBusyError extends Error {
  override name = 'BuildingSetsBusyError'
  statusCode = 503

  constructor() {
    super(
      'Alexandria is still checking other Custom Building Sets, so nothing changed; try again in a minute'
    )
  }
}
