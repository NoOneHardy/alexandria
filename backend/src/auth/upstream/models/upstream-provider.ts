import type {UpstreamIdentity} from '../../../accounts/index.ts'

export interface UpstreamProvider {
  buildAuthorizationUrl(request: {
    state: string
    callbackUrl: string
    codeChallenge: string
  }): string
  /**
   * @throws {UpstreamLoginFailedError} when the callback does not prove who
   * logged in.
   */
  identify(callback: {
    query: Record<string, unknown>
    callbackUrl: string
    codeVerifier: string
  }): Promise<UpstreamIdentity>
}
