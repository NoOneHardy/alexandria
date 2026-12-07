import {loginCallbackQuerySchema} from '@alexandria/common/login-callback-query-schema'
import {loginQuerySchema} from '@alexandria/common/login-query-schema'
import type {FastifyPluginCallback} from 'fastify'
import {clearSessionCookie} from '../clear-session-cookie.ts'
import type {Auth} from '../models/auth.ts'
import type {SessionCookieOptions} from '../models/session-cookie-options.ts'
import {sessionCookieName} from '../session-cookie-name.ts'
import {setSessionCookie} from '../set-session-cookie.ts'

const notAllowedPath = '/not-allowed'
const loginStateCookieName = 'alexandria_login_state'
const callbackPath = '/api/auth/callback'
const loginStateLifetimeSeconds = 10 * 60

export const authRoutes: FastifyPluginCallback<{
  auth: Auth
  cookieOptions: SessionCookieOptions
}> = (app, {auth, cookieOptions}, done) => {
  app.get('/api/auth/login', (request, reply) => {
    const {returnTo} = loginQuerySchema.parse(request.query)
    const {redirectUrl, state} = auth.startLogin({returnTo})
    reply.setCookie(loginStateCookieName, state, {
      ...loginStateCookieAttributes(cookieOptions),
      maxAge: loginStateLifetimeSeconds
    })
    return reply.redirect(redirectUrl, 303)
  })

  app.get(callbackPath, async (request, reply) => {
    const result = await auth.completeLogin(
      loginCallbackQuerySchema.parse(request.query),
      request.cookies[loginStateCookieName]
    )
    reply.clearCookie(
      loginStateCookieName,
      loginStateCookieAttributes(cookieOptions)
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
  done()
}

function loginStateCookieAttributes({secure}: SessionCookieOptions) {
  return {path: callbackPath, httpOnly: true, sameSite: 'lax', secure} as const
}
