import {
  type ConnectInteraction,
  type ConnectRedirect,
  consentDecisionSchema,
} from '@alexandria/common/oauth'
import type {FastifyInstance} from 'fastify'
import {z} from 'zod'
import type {AuthorizationServer} from '../modules/auth/index.ts'
import {sessionCookieName} from './authentication.ts'

const paramsSchema = z.object({uid: z.string()})

/**
 * The JSON API of the connect page at `/connect/<uid>`. It sits under the
 * page's path so that it receives `oidc-provider`'s interaction cookie, which
 * only the browser that started the authorization has.
 */
export function registerConnectRoutes(
  app: FastifyInstance,
  authorizationServer: AuthorizationServer,
): void {
  app.get(
    '/connect/:uid/api/interaction',
    (request, reply): Promise<ConnectInteraction> =>
      authorizationServer.interaction(
        {req: request.raw, res: reply.raw},
        paramsSchema.parse(request.params).uid,
      ),
  )

  app.post(
    '/connect/:uid/api/login',
    async (request, reply): Promise<ConnectRedirect> => ({
      redirectTo: await authorizationServer.logIn(
        {req: request.raw, res: reply.raw},
        paramsSchema.parse(request.params).uid,
        request.cookies[sessionCookieName],
      ),
    }),
  )

  app.post(
    '/connect/:uid/api/consent',
    async (request, reply): Promise<ConnectRedirect> => ({
      redirectTo: await authorizationServer.decide(
        {req: request.raw, res: reply.raw},
        paramsSchema.parse(request.params).uid,
        consentDecisionSchema.parse(request.body).decision,
      ),
    }),
  )
}
