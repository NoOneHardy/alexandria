import {
  loginCallbackQuerySchema,
  loginQuerySchema,
} from '@alexandria/common/auth'
import type {FastifyInstance} from 'fastify'
import type {Auth} from '../modules/auth/index.ts'
import {
  clearSessionCookie,
  sessionCookieName,
  setSessionCookie,
  type SessionCookieOptions,
} from './authentication.ts'

const notAllowedPath = '/not-allowed'

export function registerAuthRoutes(
  app: FastifyInstance,
  auth: Auth,
  cookieOptions: SessionCookieOptions,
): void {
  app.get('/api/auth/login', (request, reply) => {
    const {returnTo} = loginQuerySchema.parse(request.query)
    return reply.redirect(auth.startLogin({returnTo}), 303)
  })

  app.get('/api/auth/callback', async (request, reply) => {
    const result = await auth.completeLogin(
      loginCallbackQuerySchema.parse(request.query),
    )
    if (result.outcome === 'not-allowed') {
      return reply.redirect(notAllowedPath, 303)
    }
    setSessionCookie(reply, result.session, cookieOptions)
    return reply.redirect(result.returnTo, 303)
  })

  app.post('/api/auth/logout', (request, reply) => {
    auth.logout(request.cookies[sessionCookieName])
    clearSessionCookie(reply, cookieOptions)
    return reply.status(204).send()
  })
}
