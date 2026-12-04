import fastifyCookie from '@fastify/cookie'
import Fastify, {type FastifyInstance} from 'fastify'
import type {Config} from './config.ts'
import {openDatabase} from './db/database.ts'
import {registerAuthRoutes} from './http/auth-routes.ts'
import {registerAuthentication} from './http/authentication.ts'
import {registerFakeLoginPageRoutes} from './http/fake-login-page-routes.ts'
import {registerHealthRoutes} from './http/health-routes.ts'
import {registerMeRoutes} from './http/me-routes.ts'
import {registerProblemDetails} from './http/problem-details.ts'
import {createAccounts} from './modules/accounts/index.ts'
import {
  createAuth,
  createFakeUpstreamProvider,
  createGitHubUpstreamProvider,
  type UpstreamProvider,
} from './modules/auth/index.ts'

export interface BuildAppOptions {
  logStream?: {write(line: string): void}
  /** Reaches the upstream provider's HTTP endpoints; tests fake it. */
  fetch?: typeof fetch
}

export function buildApp(
  config: Config,
  {logStream, fetch = globalThis.fetch}: BuildAppOptions = {},
): FastifyInstance {
  const db = openDatabase(config.DATABASE_PATH)
  const app = Fastify({
    logger: {
      level: config.LOG_LEVEL,
      ...(logStream === undefined ? {} : {stream: logStream}),
    },
  })
  app.addHook('onClose', () => {
    db.$client.close()
  })

  const accounts = createAccounts(db)
  const auth = createAuth({
    db,
    accounts,
    upstream: upstreamProvider(config, app, fetch),
    allowedGithubIds: config.ALLOWED_GITHUB_IDS,
    publicBaseUrl: config.PUBLIC_BASE_URL,
  })
  const cookieOptions = {
    secure: new URL(config.PUBLIC_BASE_URL).protocol === 'https:',
  }

  void app.register(fastifyCookie)
  registerProblemDetails(app)
  registerAuthentication(app, auth, cookieOptions)
  registerHealthRoutes(app)
  registerAuthRoutes(app, auth, cookieOptions)
  registerMeRoutes(app, accounts)
  if (config.AUTH_PROVIDER === 'fake') {
    registerFakeLoginPageRoutes(app)
  }
  return app
}

function upstreamProvider(
  config: Config,
  app: FastifyInstance,
  fetch: typeof globalThis.fetch,
): UpstreamProvider {
  switch (config.AUTH_PROVIDER) {
    case 'fake':
      app.log.warn(
        'AUTH_PROVIDER=fake: ANYONE CAN LOG IN AS ANY ACCOUNT. The fake login provider is only for tests; never run it in production.',
      )
      return createFakeUpstreamProvider(config.PUBLIC_BASE_URL)
    case 'github':
      return createGitHubUpstreamProvider(
        {
          clientId: config.GITHUB_CLIENT_ID,
          clientSecret: config.GITHUB_CLIENT_SECRET,
        },
        fetch,
      )
  }
}
