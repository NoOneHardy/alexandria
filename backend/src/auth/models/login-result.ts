import type {LoginFailureReason} from '@alexandria/common/login-failure-reason-schema'
import type {RefusedLogin} from '@alexandria/common/refused-login-schema'
import type {WebSession} from './web-session.ts'

export type LoginResult =
  | {outcome: 'logged-in'; session: WebSession; returnTo: string}
  | {outcome: 'not-allowed'; refusedLogin: RefusedLogin}
  | {outcome: 'failed'; reason: LoginFailureReason; returnTo: string}
