import type {UpstreamIdentity} from '../../../accounts/index.ts'

export interface UpstreamProvider {
  buildAuthorizationUrl(request: {
    state: string
    callbackUrl: string
    codeChallenge: string
  }): string
  /**
   * @throws {UpstreamLoginCancelledError} when the person cancelled at the
   * upstream provider.
   * @throws {UpstreamLoginTooLateError} when the upstream provider no longer
   * takes the code, because it ran out or was used.
   * @throws {UpstreamLoginFailedError} when the callback does not prove who
   * logged in.
   */
  identify(callback: {
    query: Record<string, unknown>
    callbackUrl: string
    codeVerifier: string
  }): Promise<UpstreamIdentity>
}
