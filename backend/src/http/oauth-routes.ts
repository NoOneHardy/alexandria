import middie from '@fastify/middie'
import rateLimit from '@fastify/rate-limit'
import type {ProtectedResourceMetadata} from '@alexandria/common/oauth'
import type {FastifyInstance} from 'fastify'
import type {AuthorizationServer} from '../modules/auth/index.ts'

const registrationsPerHour = 30

class TooManyRegistrationsError extends Error {
  override name = 'TooManyRegistrationsError'
  statusCode = 429

  constructor() {
    super('Too many client registrations, try again later')
  }
}

/**
 * Mounts `oidc-provider` for `/oauth/*` and its metadata, and serves the
 * protected resource metadata of `/mcp`.
 */
export function registerOauthRoutes(
  app: FastifyInstance,
  authorizationServer: AuthorizationServer,
): void {
  // oidc-provider answers in middie's onRequest hook, before any route, so the
  // limit must be a hook that runs before it.
  void app.register(rateLimit, {global: false}).after(() => {
    const registrationLimit = app.createRateLimit({
      max: registrationsPerHour,
      timeWindow: '1 hour',
    })
    app.addHook('onRequest', async (request, reply) => {
      const path = request.url.split('?', 1)[0]
      if (request.method !== 'POST' || path !== '/oauth/register') {
        return
      }
      const limit = await registrationLimit(request)
      if (!limit.isAllowed && limit.isExceeded) {
        void reply.header('retry-after', limit.ttlInSeconds)
        throw new TooManyRegistrationsError()
      }
    })
  })

  // Mounted without a prefix: middie strips a mount prefix from the URL, which
  // would put the metadata under /.well-known out of reach.
  void app.register(middie).after(() => {
    app.use((req, res, next) => {
      if (!authorizationServer.handle({req, res})) {
        next()
      }
    })
  })

  for (const url of [
    '/.well-known/oauth-protected-resource',
    '/.well-known/oauth-protected-resource/mcp',
  ]) {
    app.get(
      url,
      (): ProtectedResourceMetadata =>
        authorizationServer.protectedResourceMetadata,
    )
  }
}
