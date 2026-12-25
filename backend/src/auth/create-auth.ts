import {createHash, randomBytes} from 'node:crypto'
import {and, eq, gt} from 'drizzle-orm'
import {loginFailureReasonSchema} from '@alexandria/common/login-failure-reason-schema'
import type {FastifyBaseLogger} from 'fastify'
import type {Account, Accounts, UpstreamIdentity} from '../accounts/index.ts'
import type {Database} from '../db/models/database.ts'
import type {Actor} from '../shared/models/actor.ts'
import {NotLoggedInError} from './errors/not-logged-in.error.ts'
import {hashToken} from './hash-token.ts'
import {LOGIN_STATE_LIFETIME_SECONDS} from './login-state-lifetime-seconds.ts'
import type {Auth} from './models/auth.ts'
import type {WebSession} from './models/web-session.ts'
import {loginStates} from './tables/login-states.table.ts'
import {webSessions} from './tables/web-sessions.table.ts'
import {UpstreamLoginCancelledError} from './upstream/errors/upstream-login-cancelled.error.ts'
import {UpstreamLoginFailedError} from './upstream/errors/upstream-login-failed.error.ts'
import {UpstreamLoginTooLateError} from './upstream/errors/upstream-login-too-late.error.ts'
import type {UpstreamProvider} from './upstream/models/upstream-provider.ts'

const WEB_SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000

interface AuthOptions {
  db: Database
  log: FastifyBaseLogger
  accounts: Accounts
  upstream: UpstreamProvider
  allowedGithubIds: readonly string[]
  publicBaseUrl: string
}

export function createAuth({
  db,
  log,
  accounts,
  upstream,
  allowedGithubIds,
  publicBaseUrl
}: AuthOptions): Auth {
  const allowList = new Set(allowedGithubIds)
  const reasons = loginFailureReasonSchema.enum
  const callbackUrl = `${publicBaseUrl}/api/auth/callback`

  function isAllowed(identity: {provider: string; subject: string}): boolean {
    return identity.provider === 'github' && allowList.has(identity.subject)
  }

  function startSession(account: Account): WebSession {
    const token = randomBytes(32).toString('base64url')
    const expiresAt = new Date(Date.now() + WEB_SESSION_LIFETIME_MS)
    db.insert(webSessions)
      .values({tokenHash: hashToken(token), accountId: account.id, expiresAt})
      .run()
    return {token, expiresAt, actor: createWebActor(account)}
  }

  function resumeWebSession(token: string | undefined): WebSession | null {
    if (token === undefined) return null
    const tokenHash = hashToken(token)
    const session = db
      .select()
      .from(webSessions)
      .where(
        and(
          eq(webSessions.tokenHash, tokenHash),
          gt(webSessions.expiresAt, new Date())
        )
      )
      .get()
    const account =
      session === undefined
        ? undefined
        : accounts.findAccount(session.accountId)
    if (account === undefined || !isAllowed(account)) return null
    const expiresAt = new Date(Date.now() + WEB_SESSION_LIFETIME_MS)
    db.update(webSessions)
      .set({expiresAt})
      .where(eq(webSessions.tokenHash, tokenHash))
      .run()
    return {token, expiresAt, actor: createWebActor(account)}
  }

  return {
    startLogin({returnTo}) {
      const state = randomBytes(32).toString('base64url')
      const codeVerifier = randomBytes(32).toString('base64url')
      db.insert(loginStates)
        .values({
          state,
          codeVerifier,
          returnTo: sanitizeReturnTo(returnTo),
          expiresAt: new Date(Date.now() + LOGIN_STATE_LIFETIME_SECONDS * 1000)
        })
        .run()
      return {
        redirectUrl: upstream.buildAuthorizationUrl({
          state,
          callbackUrl,
          codeChallenge: createHash('sha256')
            .update(codeVerifier)
            .digest('base64url')
        }),
        state
      }
    },

    async completeLogin(query, browserState) {
      if (browserState !== query.state) {
        // Read, not used up: the browser that started this login can still
        // finish it.
        const started = db
          .select()
          .from(loginStates)
          .where(eq(loginStates.state, query.state))
          .get()
        return {
          outcome: 'failed',
          reason:
            started !== undefined && started.expiresAt > new Date()
              ? reasons['other-browser']
              : reasons['too-late'],
          returnTo: started?.returnTo ?? '/'
        }
      }
      const loginState = db
        .delete(loginStates)
        .where(eq(loginStates.state, query.state))
        .returning()
        .get()
      if (loginState === undefined || loginState.expiresAt <= new Date()) {
        return {
          outcome: 'failed',
          reason: reasons['too-late'],
          returnTo: loginState?.returnTo ?? '/'
        }
      }
      const {returnTo} = loginState
      let identity: UpstreamIdentity
      try {
        identity = await upstream.identify({
          query,
          callbackUrl,
          codeVerifier: loginState.codeVerifier
        })
      } catch (error) {
        if (error instanceof UpstreamLoginCancelledError) {
          return {outcome: 'failed', reason: reasons.cancelled, returnTo}
        }
        if (error instanceof UpstreamLoginTooLateError) {
          return {outcome: 'failed', reason: reasons['too-late'], returnTo}
        }
        if (error instanceof UpstreamLoginFailedError) {
          log.warn({err: error}, 'The upstream login failed')
          return {
            outcome: 'failed',
            reason: reasons['github-unreachable'],
            returnTo
          }
        }
        throw error
      }
      if (!isAllowed(identity)) {
        return {
          outcome: 'not-allowed',
          refusedLogin: {login: identity.login, githubId: identity.subject}
        }
      }
      const session = startSession(accounts.recordLogin(identity))
      return {outcome: 'logged-in', session, returnTo}
    },

    resumeWebSession,

    findAllowedAccount(accountId) {
      const account = accounts.findAccount(accountId)
      return account !== undefined && isAllowed(account) ? account : undefined
    },

    authenticateWebSession(token) {
      const session = resumeWebSession(token)
      if (session === null) throw new NotLoggedInError()
      return session
    },

    logOut(token) {
      if (token !== undefined) {
        db.delete(webSessions)
          .where(eq(webSessions.tokenHash, hashToken(token)))
          .run()
      }
    }
  }
}

function createWebActor(account: Account): Actor {
  return {accountId: account.id, displayName: account.displayName, agent: null}
}

const PLACEHOLDER_ORIGIN = 'http://alexandria.invalid'

function sanitizeReturnTo(returnTo: string | undefined): string {
  if (returnTo?.startsWith('/') !== true) return '/'
  const url = new URL(returnTo, PLACEHOLDER_ORIGIN)
  const path = url.pathname + url.search + url.hash
  // Checked after URL normalization, since dot-segments can turn a path like
  // `/.//evil.example` into the protocol-relative `//evil.example`.
  return url.origin === PLACEHOLDER_ORIGIN && /^\/(?![/\\])/.test(path)
    ? path
    : '/'
}
