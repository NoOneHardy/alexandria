import fastifyCookie from '@fastify/cookie'
import Fastify, {type FastifyInstance} from 'fastify'
import type {Config} from './config.ts'
import {openDatabase} from './db/database.ts'
import {registerAuthRoutes} from './http/auth-routes.ts'
import {
  registerAuthentication,
  sessionCookieName
} from './http/authentication.ts'
import {registerConnectRoutes} from './http/connect-routes.ts'
import {registerFakeLoginPageRoutes} from './http/fake-login-page-routes.ts'
import {registerHealthRoutes} from './http/health-routes.ts'
import {registerMeRoutes} from './http/me-routes.ts'
import {registerOauthRoutes} from './http/oauth-routes.ts'
import {registerProblemDetails} from './http/problem-details.ts'
import {createAccounts} from './modules/accounts/index.ts'
import {
  createAuth,
  createAuthorizationServer,
  createFakeUpstreamProvider,
  createGitHubUpstreamProvider,
  deleteExpiredRows,
  type UpstreamProvider
} from './modules/auth/index.ts'

const storageCleanupIntervalMs = 60 * 60 * 1000

export interface BuildAppOptions {
  logStream?: {write(line: string): void}
  // Tests fake the upstream provider's HTTP endpoints through it.
  fetch?: typeof fetch
}

export function buildApp(
  config: Config,
  {logStream, fetch = globalThis.fetch}: BuildAppOptions = {}
): FastifyInstance {
  const db = openDatabase(config.DATABASE_PATH)
  const app = Fastify({
    // Like the proxy's trusted_proxies, so the client IP is the first address
    // in X-Forwarded-For that no private proxy added.
    trustProxy: ['loopback', 'linklocal', 'uniquelocal'],
    logger: {
      level: config.LOG_LEVEL,
      ...(logStream === undefined ? {} : {stream: logStream})
    }
  })
  const cleanUpStorage = () => {
    const deleted = deleteExpiredRows(db)
    if (Object.values(deleted).some((count) => count > 0)) {
      app.log.info(deleted, 'Deleted expired rows from storage')
    }
  }
  cleanUpStorage()
  const storageCleanup = setInterval(() => {
    try {
      cleanUpStorage()
    } catch (error) {
      app.log.error({err: error}, 'Could not delete expired rows from storage')
    }
  }, storageCleanupIntervalMs).unref()
  app.addHook('onClose', () => {
    clearInterval(storageCleanup)
    db.$client.close()
  })

  const accounts = createAccounts(db)
  const auth = createAuth({
    db,
    accounts,
    upstream: upstreamProvider(config, app, fetch),
    allowedGithubIds: config.ALLOWED_GITHUB_IDS,
    publicBaseUrl: config.PUBLIC_BASE_URL
  })
  const authorizationServer = createAuthorizationServer({
    db,
    auth,
    publicBaseUrl: config.PUBLIC_BASE_URL,
    cookieSecret: config.COOKIE_SECRET,
    signingKey: config.OIDC_SIGNING_KEY,
    webSessionCookieName: sessionCookieName
  })
  const cookieOptions = {
    secure: new URL(config.PUBLIC_BASE_URL).protocol === 'https:'
  }

  void app.register(fastifyCookie)
  registerProblemDetails(app)
  registerAuthentication(app, auth, cookieOptions)
  registerHealthRoutes(app)
  registerAuthRoutes(app, auth, cookieOptions)
  registerMeRoutes(app, accounts)
  registerOauthRoutes(app, authorizationServer)
  registerConnectRoutes(app, authorizationServer)
  if (config.AUTH_PROVIDER === 'fake') {
    registerFakeLoginPageRoutes(app)
  }
  return app
}

function upstreamProvider(
  config: Config,
  app: FastifyInstance,
  fetch: typeof globalThis.fetch
): UpstreamProvider {
  switch (config.AUTH_PROVIDER) {
    case 'fake':
      app.log.warn(
        'AUTH_PROVIDER=fake: ANYONE CAN LOG IN AS ANY ACCOUNT. The fake login provider is only for tests; never run it in production.'
      )
      return createFakeUpstreamProvider(config.PUBLIC_BASE_URL)
    case 'github':
      return createGitHubUpstreamProvider(
        {
          clientId: config.GITHUB_CLIENT_ID,
          clientSecret: config.GITHUB_CLIENT_SECRET
        },
        fetch
      )
  }
}
