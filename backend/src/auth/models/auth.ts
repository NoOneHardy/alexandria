import type {LoginCallbackQuery} from '@alexandria/common/login-callback-query-schema'
import type {LoginQuery} from '@alexandria/common/login-query-schema'
import type {Account} from '../../accounts/index.ts'
import type {LoginResult} from './login-result.ts'
import type {StartedLogin} from './started-login.ts'
import type {WebSession} from './web-session.ts'

export interface Auth {
  startLogin(request: LoginQuery): StartedLogin
  /**
   * A login that fails comes back as `failed` with its reason and the page
   * the person asked for, never as an error.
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
