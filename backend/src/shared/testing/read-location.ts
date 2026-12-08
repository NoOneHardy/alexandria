import type {LightMyRequestResponse} from 'fastify'

export function readLocation(response: LightMyRequestResponse): string {
  const {location} = response.headers
  if (typeof location !== 'string') {
    throw new Error(
      `Expected a redirect, got ${String(response.statusCode)}: ${response.body}`
    )
  }
  return location
}
