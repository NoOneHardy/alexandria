import type {LoginCallbackQuery} from '@alexandria/common/login-callback-query-schema'
import type {LoginQuery} from '@alexandria/common/login-query-schema'
import type {Account} from '../../accounts/index.ts'
import type {LoginResult} from './login-result.ts'
import type {StartedLogin} from './started-login.ts'
import type {WebSession} from './web-session.ts'

export interface Auth {
  startLogin(request: LoginQuery): StartedLogin
  /**
   * @throws {LoginStateInvalidError} when the `state` doesn't match the
   * browser's, or is unknown, used or expired.
   * @throws {UpstreamLoginFailedError} when the upstream provider can't tell
   * who logged in.
   */
  completeLogin(
    callbackQuery: LoginCallbackQuery,
    browserState: string | undefined
  ): Promise<LoginResult>
  resumeWebSession(token: string | undefined): WebSession | null
  findAllowedAccount(accountId: string): Account | undefined
  /** @throws {NotLoggedInError} when there is no live web session. */
  authenticateWebSession(token: string | undefined): WebSession
  logOut(token: string | undefined): void
}
