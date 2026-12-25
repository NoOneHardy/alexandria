import fastifyCookie from '@fastify/cookie'
import Fastify, {type FastifyInstance} from 'fastify'
import {createAccounts} from '../accounts/index.ts'
import {createIdeas, ideasRoutes} from '../ideas/index.ts'
import {createProblems, problemsRoutes} from '../problems/index.ts'
import {createProposals, proposalsRoutes} from '../proposals/index.ts'
import {
  buildingModelsRoutes,
  buildingSetsRoutes,
  createBuildingSets,
  createVillage,
  villageRoutes
} from '../village/index.ts'
import {
  authRoutes,
  connectRoutes,
  createAuth,
  createAuthorizationServer,
  createFakeUpstreamProvider,
  createGitHubUpstreamProvider,
  fakeLoginPageRoutes,
  meRoutes,
  oauthRoutes,
  registerOidcProvider,
  registerWebSessionAuthentication,
  SESSION_COOKIE_NAME,
  startStorageCleanup,
  type UpstreamProvider
} from '../auth/index.ts'
import type {Config} from '../config/config-schema.ts'
import {openDatabase} from '../db/open-database.ts'
import {mcpRoutes} from '../mcp/index.ts'
import {registerProblemDetails} from './register-problem-details.ts'
import {healthRoutes} from './routes/health.routes.ts'

interface BuildAppOptions {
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
    // For receiving a request, not for answering it.
    requestTimeout: 60_000,
    logger: {
      level: config.LOG_LEVEL,
      ...(logStream === undefined ? {} : {stream: logStream})
    }
  })
  const stopStorageCleanup = startStorageCleanup(db, app.log)
  const accounts = createAccounts(db)
  const problems = createProblems(db)
  const ideas = createIdeas(db, problems)
  const proposals = createProposals(db, ideas)
  const buildingSets = createBuildingSets({
    db,
    ideas,
    path: config.BUILDING_SETS_PATH,
    log: app.log
  })
  const village = createVillage(db, ideas, problems, buildingSets)
  app.addHook('onClose', () => {
    stopStorageCleanup()
    buildingSets.stopChecking()
    db.$client.close()
  })
  const auth = createAuth({
    db,
    log: app.log,
    accounts,
    upstream: createUpstreamProvider(config, app, fetch),
    allowedGithubIds: config.ALLOWED_GITHUB_IDS,
    publicBaseUrl: config.PUBLIC_BASE_URL
  })
  const authorizationServer = createAuthorizationServer({
    db,
    log: app.log,
    auth,
    publicBaseUrl: config.PUBLIC_BASE_URL,
    cookieSecret: config.COOKIE_SECRET,
    signingKey: config.OIDC_SIGNING_KEY,
    webSessionCookieName: SESSION_COOKIE_NAME
  })
  const cookieOptions = {
    secure: new URL(config.PUBLIC_BASE_URL).protocol === 'https:'
  }

  void app.register(fastifyCookie, {secret: config.COOKIE_SECRET})
  registerProblemDetails(app)
  registerWebSessionAuthentication(app, auth, cookieOptions)
  registerOidcProvider(
    app,
    authorizationServer,
    config.OIDC_REGISTRATIONS_PER_HOUR
  )
  void app.register(healthRoutes)
  void app.register(authRoutes, {auth, cookieOptions})
  void app.register(meRoutes, {accounts})
  void app.register(ideasRoutes, {ideas})
  void app.register(problemsRoutes, {problems, ideas})
  void app.register(proposalsRoutes, {proposals})
  void app.register(villageRoutes, {village})
  void app.register(buildingSetsRoutes, {buildingSets})
  void app.register(buildingModelsRoutes, {buildingSets})
  void app.register(oauthRoutes, {authorizationServer})
  void app.register(connectRoutes, {authorizationServer})
  void app.register(mcpRoutes, {
    authorizationServer,
    ideas,
    problems,
    proposals,
    buildingSets
  })
  if (config.AUTH_PROVIDER === 'fake') void app.register(fakeLoginPageRoutes)
  return app
}

function createUpstreamProvider(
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
