import type {UpstreamIdentity} from '../accounts/index.ts'

/**
 * The upstream identity provider people log in with. Alexandria sends the
 * browser to `authorizationUrl` and the provider sends it back to
 * `callbackUrl` with our `state` and its own query parameters.
 */
export interface UpstreamProvider {
  authorizationUrl(request: {state: string; callbackUrl: string}): string
  /**
   * @throws {UpstreamLoginFailedError} when the callback does not prove who
   * logged in.
   */
  identify(callback: {
    query: Record<string, unknown>
    callbackUrl: string
  }): Promise<UpstreamIdentity>
}

export class UpstreamLoginFailedError extends Error {
  override name = 'UpstreamLoginFailedError'
}
