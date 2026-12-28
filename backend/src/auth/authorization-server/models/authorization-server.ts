import type {ConnectInteraction} from '@alexandria/common/connect-interaction-schema'
import type {ConsentChoice} from '@alexandria/common/consent-choice-schema'
import type {ProtectedResourceMetadata} from '@alexandria/common/protected-resource-metadata-schema'
import type {AccessTokenAuthentication} from './access-token-authentication.ts'
import type {RawHttp} from './raw-http.ts'

export interface AuthorizationServer {
  /**
   * Serves the request when it belongs to `oidc-provider` (`/oauth/*` and the
   * authorization server metadata), and returns whether it did.
   */
  serveOidcRequest(http: RawHttp): boolean
  protectedResourceMetadata: ProtectedResourceMetadata
  /**
   * The Agent is the token's registered client.
   *
   * @throws {InvalidAccessTokenError} unless the token exists, is unexpired,
   * carries the `mcp` scope, has `/mcp` as its audience, and belongs to a live
   * grant for the same client and an Account on the allow list.
   */
  authenticateAccessToken(token: string): Promise<AccessTokenAuthentication>
  /**
   * The step the connect page of interaction `uid` is at. Only the browser
   * that started the authorization holds the interaction's cookie. Once the
   * interaction is answered, the Account that answered still learns what it
   * answered.
   *
   * @throws {InteractionNotFoundError} when the request carries no live
   * interaction with that uid, and the web session's Account didn't answer it.
   */
  getConnectInteraction(
    http: RawHttp,
    uid: string,
    webSessionToken: string | undefined
  ): Promise<ConnectInteraction>
  /**
   * Logs the interaction in with the web session, or sends the browser to the
   * login page and from there back to the connect page when there is no live
   * one. Returns the URL to send the browser to.
   *
   * @throws {InteractionNotFoundError}
   */
  logIn(
    http: RawHttp,
    uid: string,
    webSessionToken: string | undefined
  ): Promise<string>
  /**
   * Records the person's consent decision and returns the URL that resumes the
   * authorization. Allowing counts only for the Account that was asked: with
   * another one or nobody logged in, nothing is recorded and the resumed
   * authorization asks to log in.
   *
   * @throws {InteractionNotFoundError}
   */
  decide(
    http: RawHttp,
    uid: string,
    decision: ConsentChoice,
    webSessionToken: string | undefined
  ): Promise<string>
}
