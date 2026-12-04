import {createHash, randomBytes} from 'node:crypto'
import type {LoginCallbackQuery, LoginQuery} from '@alexandria/common/auth'
import {and, eq, gt} from 'drizzle-orm'
import type {Actor} from '../../actor.ts'
import type {Database} from '../../db/database.ts'
import {loginStates, webSessions} from '../../db/schema.ts'
import type {Account, Accounts} from '../accounts/index.ts'
import type {UpstreamProvider} from './upstream-provider.ts'

export {
  createAuthorizationServer,
  InteractionNotFoundError,
  type AuthorizationServer,
} from './authorization-server.ts'
export {
  createFakeUpstreamProvider,
  fakeLoginPagePath,
} from './fake-upstream-provider.ts'
export {deleteExpiredRows, type DeletedRows} from './storage-cleanup.ts'
export {
  UpstreamLoginFailedError,
  type UpstreamProvider,
} from './upstream-provider.ts'

const webSessionLifetimeMs = 30 * 24 * 60 * 60 * 1000
const loginStateLifetimeMs = 10 * 60 * 1000

export class NotLoggedInError extends Error {
  override name = 'NotLoggedInError'
}

export class LoginStateInvalidError extends Error {
  override name = 'LoginStateInvalidError'
}

export interface WebSession {
  /** The opaque value the browser keeps in its session cookie. */
  token: string
  expiresAt: Date
  actor: Actor
}

export type LoginResult =
  | {outcome: 'logged-in'; session: WebSession; returnTo: string}
  | {outcome: 'not-allowed'}

export interface Auth {
  /** Starts an upstream login and returns the URL to send the browser to. */
  startLogin(request: LoginQuery): string
  /**
   * Finishes an upstream login from the callback's query. Only an Account on
   * the allow list is stored and gets a web session.
   *
   * @throws {LoginStateInvalidError} when the `state` is unknown, used or
   * expired.
   * @throws {UpstreamLoginFailedError} when the upstream provider can't tell
   * who logged in.
   */
  completeLogin(callbackQuery: LoginCallbackQuery): Promise<LoginResult>
  /**
   * The live web session for a cookie token, extended to 30 days from now, or
   * null. A session whose Account has left the allow list is not live.
   */
  resumeWebSession(token: string | undefined): WebSession | null
  /** The Account, if it exists and is on the current allow list. */
  findAllowedAccount(accountId: string): Account | undefined
  /** @throws {NotLoggedInError} when there is no live web session. */
  authenticateWebSession(token: string | undefined): WebSession
  logout(token: string | undefined): void
}

export interface AuthOptions {
  db: Database
  accounts: Accounts
  upstream: UpstreamProvider
  allowedGithubIds: readonly string[]
  publicBaseUrl: string
}

export function createAuth({
  db,
  accounts,
  upstream,
  allowedGithubIds,
  publicBaseUrl,
}: AuthOptions): Auth {
  const allowList = new Set(allowedGithubIds)
  const callbackUrl = `${publicBaseUrl}/api/auth/callback`

  function isAllowed(identity: {provider: string; subject: string}): boolean {
    return identity.provider === 'github' && allowList.has(identity.subject)
  }

  function startSession(account: Account): WebSession {
    const token = randomBytes(32).toString('base64url')
    const expiresAt = new Date(Date.now() + webSessionLifetimeMs)
    db.insert(webSessions)
      .values({tokenHash: hashToken(token), accountId: account.id, expiresAt})
      .run()
    return {token, expiresAt, actor: webActor(account)}
  }

  function resumeWebSession(token: string | undefined): WebSession | null {
    if (token === undefined) {
      return null
    }
    const tokenHash = hashToken(token)
    const session = db
      .select()
      .from(webSessions)
      .where(
        and(
          eq(webSessions.tokenHash, tokenHash),
          gt(webSessions.expiresAt, new Date()),
        ),
      )
      .get()
    const account =
      session === undefined
        ? undefined
        : accounts.findAccount(session.accountId)
    if (account === undefined || !isAllowed(account)) {
      return null
    }
    const expiresAt = new Date(Date.now() + webSessionLifetimeMs)
    db.update(webSessions)
      .set({expiresAt})
      .where(eq(webSessions.tokenHash, tokenHash))
      .run()
    return {token, expiresAt, actor: webActor(account)}
  }

  return {
    startLogin({returnTo}) {
      const state = randomBytes(32).toString('base64url')
      db.insert(loginStates)
        .values({
          state,
          returnTo: sameOriginPath(returnTo),
          expiresAt: new Date(Date.now() + loginStateLifetimeMs),
        })
        .run()
      return upstream.authorizationUrl({state, callbackUrl})
    },

    async completeLogin(query) {
      const loginState = db
        .delete(loginStates)
        .where(
          and(
            eq(loginStates.state, query.state),
            gt(loginStates.expiresAt, new Date()),
          ),
        )
        .returning()
        .get()
      if (loginState === undefined) {
        throw new LoginStateInvalidError(
          'The login took too long or was already used',
        )
      }
      const identity = await upstream.identify({query, callbackUrl})
      if (!isAllowed(identity)) {
        return {outcome: 'not-allowed'}
      }
      const session = startSession(accounts.recordLogin(identity))
      return {outcome: 'logged-in', session, returnTo: loginState.returnTo}
    },

    resumeWebSession,

    findAllowedAccount(accountId) {
      const account = accounts.findAccount(accountId)
      return account !== undefined && isAllowed(account) ? account : undefined
    },

    authenticateWebSession(token) {
      const session = resumeWebSession(token)
      if (session === null) {
        throw new NotLoggedInError()
      }
      return session
    },

    logout(token) {
      if (token !== undefined) {
        db.delete(webSessions)
          .where(eq(webSessions.tokenHash, hashToken(token)))
          .run()
      }
    },
  }
}

function webActor(account: Account): Actor {
  return {accountId: account.id, displayName: account.displayName, agent: null}
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

const placeholderOrigin = 'http://alexandria.invalid'

function sameOriginPath(returnTo: string | undefined): string {
  if (returnTo?.startsWith('/') !== true) {
    return '/'
  }
  const url = new URL(returnTo, placeholderOrigin)
  const path = url.pathname + url.search + url.hash
  // Checked after URL normalization, since dot-segments can turn a path like
  // `/.//evil.example` into the protocol-relative `//evil.example`.
  return url.origin === placeholderOrigin && /^\/(?![/\\])/.test(path)
    ? path
    : '/'
}
