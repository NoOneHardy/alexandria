import type {FastifyReply} from 'fastify'
import type {SessionCookieOptions} from './models/session-cookie-options.ts'
import type {WebSession} from './models/web-session.ts'
import {SESSION_COOKIE_NAME} from './session-cookie-name.ts'

export function setSessionCookie(
  reply: FastifyReply,
  session: WebSession,
  {secure}: SessionCookieOptions
): void {
  reply.setCookie(SESSION_COOKIE_NAME, session.token, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure,
    expires: session.expiresAt
  })
}
