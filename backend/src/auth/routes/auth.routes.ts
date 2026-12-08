import {loginCallbackQuerySchema} from '@alexandria/common/login-callback-query-schema'
import {loginQuerySchema} from '@alexandria/common/login-query-schema'
import type {FastifyPluginCallback} from 'fastify'
import {clearSessionCookie} from '../clear-session-cookie.ts'
import type {Auth} from '../models/auth.ts'
import type {SessionCookieOptions} from '../models/session-cookie-options.ts'
import {SESSION_COOKIE_NAME} from '../session-cookie-name.ts'
import {setSessionCookie} from '../set-session-cookie.ts'

const NOT_ALLOWED_PATH = '/not-allowed'
const LOGIN_STATE_COOKIE_NAME = 'alexandria_login_state'
const CALLBACK_PATH = '/api/auth/callback'
const LOGIN_STATE_LIFETIME_SECONDS = 10 * 60

export const authRoutes: FastifyPluginCallback<{
  auth: Auth
  cookieOptions: SessionCookieOptions
}> = (app, {auth, cookieOptions}, done) => {
  app.get('/api/auth/login', (request, reply) => {
    const {returnTo} = loginQuerySchema.parse(request.query)
    const {redirectUrl, state} = auth.startLogin({returnTo})
    reply.setCookie(LOGIN_STATE_COOKIE_NAME, state, {
      ...createLoginStateCookieAttributes(cookieOptions),
      maxAge: LOGIN_STATE_LIFETIME_SECONDS
    })
    return reply.redirect(redirectUrl, 303)
  })

  app.get(CALLBACK_PATH, async (request, reply) => {
    const result = await auth.completeLogin(
      loginCallbackQuerySchema.parse(request.query),
      request.cookies[LOGIN_STATE_COOKIE_NAME]
    )
    reply.clearCookie(
      LOGIN_STATE_COOKIE_NAME,
      createLoginStateCookieAttributes(cookieOptions)
    )
    if (result.outcome === 'not-allowed') {
      return reply.redirect(NOT_ALLOWED_PATH, 303)
    }
    setSessionCookie(reply, result.session, cookieOptions)
    return reply.redirect(result.returnTo, 303)
  })

  app.post('/api/auth/logout', (request, reply) => {
    auth.logOut(request.cookies[SESSION_COOKIE_NAME])
    clearSessionCookie(reply, cookieOptions)
    return reply.status(204).send()
  })
  done()
}

function createLoginStateCookieAttributes({secure}: SessionCookieOptions) {
  return {path: CALLBACK_PATH, httpOnly: true, sameSite: 'lax', secure} as const
}
