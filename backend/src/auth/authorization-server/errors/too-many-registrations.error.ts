export class TooManyRegistrationsError extends Error {
  override name = 'TooManyRegistrationsError'
  statusCode = 429

  constructor() {
    super('Too many client registrations, try again later')
  }
}
