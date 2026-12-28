import {BROKEN_CONNECT_REQUEST_PATH} from '@alexandria/common/broken-connect-request-path'
import type {ConnectInteraction} from '@alexandria/common/connect-interaction-schema'
import type {ConnectRedirect} from '@alexandria/common/connect-redirect-schema'
import {consentDecisionSchema} from '@alexandria/common/consent-decision-schema'
import type {FastifyPluginCallback} from 'fastify'
import {z} from 'zod'
import {readBrokenConnectRequestCookie} from '../read-broken-connect-request-cookie.ts'
import {SESSION_COOKIE_NAME} from '../../session-cookie-name.ts'
import type {AuthorizationServer} from '../models/authorization-server.ts'

const paramsSchema = z.object({uid: z.string()})

// The API sits under the connect page's path so that it receives
// `oidc-provider`'s interaction cookie, which only the browser that started the
// authorization has.
export const connectRoutes: FastifyPluginCallback<{
  authorizationServer: AuthorizationServer
}> = (app, {authorizationServer}, done) => {
  app.get(
    '/connect/:uid/api/interaction',
    (request, reply): Promise<ConnectInteraction> =>
      authorizationServer.getConnectInteraction(
        {req: request.raw, res: reply.raw},
        paramsSchema.parse(request.params).uid,
        request.cookies[SESSION_COOKIE_NAME]
      )
  )

  app.post(
    '/connect/:uid/api/login',
    async (request, reply): Promise<ConnectRedirect> => ({
      redirectTo: await authorizationServer.logIn(
        {req: request.raw, res: reply.raw},
        paramsSchema.parse(request.params).uid,
        request.cookies[SESSION_COOKIE_NAME]
      )
    })
  )

  app.post(
    '/connect/:uid/api/consent',
    async (request, reply): Promise<ConnectRedirect> => ({
      redirectTo: await authorizationServer.decide(
        {req: request.raw, res: reply.raw},
        paramsSchema.parse(request.params).uid,
        consentDecisionSchema.parse(request.body).decision,
        request.cookies[SESSION_COOKIE_NAME]
      )
    })
  )

  app.get(BROKEN_CONNECT_REQUEST_PATH, (request, reply) => {
    const brokenRequest = readBrokenConnectRequestCookie(request)
    return brokenRequest === null
      ? reply.status(204).send()
      : reply.send(brokenRequest)
  })
  done()
}
