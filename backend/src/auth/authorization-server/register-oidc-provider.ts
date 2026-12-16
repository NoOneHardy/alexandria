import middie from '@fastify/middie'
import rateLimit from '@fastify/rate-limit'
import type {FastifyInstance} from 'fastify'
import {parsePath} from '../../shared/parse-path.ts'
import {TooManyRegistrationsError} from './errors/too-many-registrations.error.ts'
import type {AuthorizationServer} from './models/authorization-server.ts'
import {REGISTRATION_PATH} from './registration-path.ts'

const REGISTRATIONS_PER_HOUR = 30

export function registerOidcProvider(
  app: FastifyInstance,
  authorizationServer: AuthorizationServer
): void {
  // oidc-provider answers in middie's onRequest hook, before any route, so the
  // limit must be a hook that runs before it.
  void app.register(rateLimit, {global: false}).after(() => {
    const registrationLimit = app.createRateLimit({
      max: REGISTRATIONS_PER_HOUR,
      timeWindow: '1 hour'
    })
    app.addHook('onRequest', async (request, reply) => {
      const path = parsePath(request.url)
      if (request.method !== 'POST' || path !== REGISTRATION_PATH) return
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
      if (!authorizationServer.serveOidcRequest({req, res})) next()
    })
  })
}
